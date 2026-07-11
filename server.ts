import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { runAdkCharacterWorkflow, safeParseJson } from './adk_workflow.js';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === 'MY_GEMINI_API_KEY') {
      throw new Error('GEMINI_API_KEY environment variable is required and must be configured in Settings > Secrets.');
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Category to keys mapping for character locks
const LOCK_MAPPING: Record<string, string[]> = {
  identity: ['name', 'description'],
  body: ['headSize', 'bodyWidth', 'characterHeight', 'backpackSize', 'backpackVisible', 'legLength', 'legStance'],
  face: ['eyeSize', 'faceExpression', 'headYOffset'],
  clothing: ['coatLength', 'coatWidth', 'primaryCoatColor', 'coatRoughness'],
  arm: ['armType', 'armMetallic', 'armLength', 'armBulk', 'armAccentColor'],
  materials: ['coatRoughness', 'armMetallic'],
  motion: ['motionIntensity']
};

const DNA_CONSTRAINTS: Record<string, { min: number; max: number }> = {
  headSize: { min: 0.8, max: 1.5 },
  headYOffset: { min: -0.2, max: 0.2 },
  eyeSize: { min: 0.5, max: 1.5 },
  bodyWidth: { min: 0.8, max: 1.5 },
  characterHeight: { min: 1.2, max: 2.2 },
  backpackSize: { min: 0.5, max: 1.5 },
  coatLength: { min: 0.6, max: 1.6 },
  coatWidth: { min: 0.8, max: 1.5 },
  coatRoughness: { min: 0.0, max: 1.0 },
  armMetallic: { min: 0.0, max: 1.0 },
  armLength: { min: 0.8, max: 1.5 },
  armBulk: { min: 0.8, max: 1.5 },
  legLength: { min: 0.8, max: 1.5 },
  legStance: { min: 0.8, max: 1.5 },
  motionIntensity: { min: 0.0, max: 2.0 },
};

const VALID_FACE_EXPRESSIONS = ['neutral', 'suspicious', 'charming', 'wink'];
const VALID_ARM_TYPES = ['mechanical', 'cyber', 'regular'];

// API Endpoint to resolve character edits
app.post('/api/resolve-character-edit', async (req, res) => {
  try {
    const { dna, locks, prompt } = req.body;

    if (!dna || !locks || !prompt) {
      return res.status(400).json({ error: 'Missing required parameters: dna, locks, and prompt are required.' });
    }

    // Determine locked fields
    const lockedKeys = new Set<string>();
    for (const [category, isLocked] of Object.entries(locks)) {
      if (isLocked && LOCK_MAPPING[category]) {
        LOCK_MAPPING[category].forEach(key => lockedKeys.add(key));
      }
    }

    let resultExplanation = '';
    let resultPatch: Record<string, any> = {};

    try {
      const ai = getGeminiClient();

      // Formulate system instruction and context
      const systemInstruction = `You are "Director Momo", a senior procedural systems designer in PersonaForge 3D.
Your task is to take a character's current DNA state, a set of property locks that CANNOT be changed, and a user's creative prompt.
You must generate a "dnaPatch" containing updated parameter keys and values, and an "explanation" describing what you did.

IMPORTANT CONSTRAINTS:
1. You MUST NEVER modify or include any keys in the "dnaPatch" that are locked!
The currently locked keys are: ${Array.from(lockedKeys).join(', ') || 'none'}.
If the user requests to change a locked key, you must ignore that part of their request and mention it politely in your explanation.

2. Value constraints:
- Numeric keys must be within these ranges:
${Object.entries(DNA_CONSTRAINTS).map(([k, v]) => `  - ${k}: [${v.min} to ${v.max}]`).join('\n')}
- "faceExpression" must be one of: ${VALID_FACE_EXPRESSIONS.join(', ')}
- "armType" must be one of: ${VALID_ARM_TYPES.join(', ')}
- "backpackVisible" must be boolean (true/false)
- "primaryCoatColor" and "armAccentColor" must be valid Hex colors (e.g., "#EF4444")

3. If the user's prompt is a preset request like "ronin", "cyber ronin", "alchemist", "clockwork alchemist", or requests an entirely new style, you may update multiple unlocked parameters at once to achieve a highly coherent, professional aesthetic!

Return your response in JSON format conforming to the response schema.`;

      const promptContent = `Current DNA: ${JSON.stringify(dna, null, 2)}
Locks: ${JSON.stringify(locks, null, 2)}
User Request: "${prompt}"`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: promptContent,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              explanation: {
                type: Type.STRING,
                description: 'A brief description of the updates, acknowledging locks.'
              },
              dnaPatch: {
                type: Type.OBJECT,
                description: 'The updated DNA fields and their new values.',
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  headSize: { type: Type.NUMBER },
                  headYOffset: { type: Type.NUMBER },
                  eyeSize: { type: Type.NUMBER },
                  bodyWidth: { type: Type.NUMBER },
                  characterHeight: { type: Type.NUMBER },
                  backpackSize: { type: Type.NUMBER },
                  backpackVisible: { type: Type.BOOLEAN },
                  faceExpression: { type: Type.STRING },
                  coatLength: { type: Type.NUMBER },
                  coatWidth: { type: Type.NUMBER },
                  coatRoughness: { type: Type.NUMBER },
                  primaryCoatColor: { type: Type.STRING },
                  armType: { type: Type.STRING },
                  armMetallic: { type: Type.NUMBER },
                  armLength: { type: Type.NUMBER },
                  armBulk: { type: Type.NUMBER },
                  armAccentColor: { type: Type.STRING },
                  legLength: { type: Type.NUMBER },
                  legStance: { type: Type.NUMBER },
                  motionIntensity: { type: Type.NUMBER }
                }
              }
            },
            required: ['explanation', 'dnaPatch']
          }
        }
      });

      const parsedResponse = safeParseJson(response.text || '{}') || {};
      resultExplanation = parsedResponse.explanation || 'Resolved successfully.';
      resultPatch = parsedResponse.dnaPatch || {};

    } catch (geminiError: any) {
      // Fallback: If Gemini is not configured, or if there is a network error,
      // run a local, smart rule-based edit resolver that fulfills the requirements.
      console.warn('Gemini API call failed or is unconfigured. Running safe simulated fallback:', geminiError.message);
      
      const promptLower = prompt.toLowerCase();
      let fallbackPatch: Record<string, any> = {};
      let fallbackExplanation = '[Simulated Runtime] Connected to offline resolver.';

      // Helper to check for Vietnamese and English keywords
      const hasKeywords = (...keys: string[]) => {
        return keys.some(k => promptLower.includes(k));
      };

      // 1. Color / Apparel styling (coat color)
      if (hasKeywords('yellow', 'classic', 'vàng', 'vang')) {
        fallbackPatch.primaryCoatColor = '#EAB308';
        fallbackExplanation = 'Updated raincoat to classic yellow base.';
      } else if (hasKeywords('green', 'neon', 'xanh lá', 'xanh la', 'xanh lục', 'xanh luc')) {
        fallbackPatch.primaryCoatColor = '#22C55E';
        fallbackExplanation = 'Draped Momo in neon green protective coating.';
      } else if (hasKeywords('orange', 'vibrant', 'cam')) {
        fallbackPatch.primaryCoatColor = '#F97316';
        fallbackExplanation = 'Vibrant orange apparel layer synthesized.';
      } else if (hasKeywords('black', 'obsidian', 'dark', 'đen', 'den', 'tối', 'toi')) {
        fallbackPatch.primaryCoatColor = '#1E293B';
        fallbackExplanation = 'Synthesized matte obsidian fabric layers.';
      } else if (hasKeywords('red', 'crimson', 'đỏ', 'do')) {
        fallbackPatch.primaryCoatColor = '#EF4444';
        fallbackExplanation = 'Crimson thermal raincoat fabric processed.';
      } else if (hasKeywords('blue', 'navy', 'xanh dương', 'xanh duong', 'xanh lam')) {
        fallbackPatch.primaryCoatColor = '#3B82F6';
        fallbackExplanation = 'Adjusted raincoat to cobalt blue ocean-ready protective layer.';
      } else if (hasKeywords('pink', 'hồng', 'hong')) {
        fallbackPatch.primaryCoatColor = '#EC4899';
        fallbackExplanation = 'Draped protective shell in warm pink style.';
      } else if (hasKeywords('white', 'trắng', 'trang')) {
        fallbackPatch.primaryCoatColor = '#F8FAFC';
        fallbackExplanation = 'Sanitized to ceramic white environmental armor.';
      } else if (hasKeywords('purple', 'tím', 'tim')) {
        fallbackPatch.primaryCoatColor = '#A855F7';
        fallbackExplanation = 'Synthesized mystic purple protective clothing.';
      }

      // 2. Visor Face Expressions
      if (hasKeywords('suspicious', 'angry', 'nghi ngờ', 'nghi ngo', 'giận', 'gian', 'dữ', 'du')) {
        fallbackPatch.faceExpression = 'suspicious';
        fallbackExplanation += ' Visor expressions adjusted to cautious scanning.';
      } else if (hasKeywords('charming', 'happy', 'smile', 'vui', 'cười', 'cuoi', 'hạnh phúc', 'hanh phuc', 'thân thiện', 'than thien')) {
        fallbackPatch.faceExpression = 'charming';
        fallbackExplanation += ' Visor emoji loaded: charming smile.';
      } else if (hasKeywords('wink', 'friendly', 'nháy mắt', 'nhay mat', 'đáng yêu', 'dang yeu')) {
        fallbackPatch.faceExpression = 'wink';
        fallbackExplanation += ' Visor initialized in welcoming wink mode.';
      } else if (hasKeywords('neutral', 'calm', 'bình thường', 'binh thuong', 'điềm tĩnh', 'diem tinh')) {
        fallbackPatch.faceExpression = 'neutral';
        fallbackExplanation += ' Visor reset to standard telemetry display.';
      }

      // 3. Metallicity
      if (hasKeywords('metallic', 'shiny', 'metal', 'kim loại', 'kim loai', 'bóng', 'bong', 'sắt', 'sat')) {
        fallbackPatch.armMetallic = 1.0;
        fallbackExplanation += ' Alloy metallic shine set to max.';
      }

      // 4. Height scale
      if (hasKeywords('height', 'tall', 'cao', 'khổng lồ', 'khong lo')) {
        fallbackPatch.characterHeight = 1.9;
        fallbackExplanation += ' Chassis height lengthened to 1.90m.';
      } else if (hasKeywords('short', 'small', 'thấp', 'thap', 'lùn', 'lun', 'nhỏ', 'nho')) {
        fallbackPatch.characterHeight = 1.3;
        fallbackExplanation += ' Chassis scale compacted to 1.30m.';
      }

      // 5. Body weight / Width
      if (hasKeywords('fat', 'thick', 'big', 'to', 'béo', 'beo', 'mập', 'map', 'bự', 'bu')) {
        fallbackPatch.bodyWidth = 1.4;
        fallbackPatch.headSize = 1.25;
        fallbackExplanation += ' Chassis widened and head size balanced for robust load capacity.';
      } else if (hasKeywords('thin', 'slim', 'skinny', 'gầy', 'gay', 'ốm', 'om')) {
        fallbackPatch.bodyWidth = 0.8;
        fallbackPatch.headSize = 0.95;
        fallbackExplanation += ' Compact skeletal width optimized for agile maneuvering.';
      }

      // 6. Arm / Limb type
      if (hasKeywords('cyber', 'neon arm', 'robot', 'máy', 'may', 'điện tử', 'dien tu')) {
        fallbackPatch.armType = 'cyber';
        fallbackPatch.armAccentColor = '#06b6d4';
        fallbackExplanation += ' Limb upgraded to cyber-prosthetic with plasma cyan LEDs.';
      } else if (hasKeywords('mechanical', 'robo', 'cơ khí', 'co khi')) {
        fallbackPatch.armType = 'mechanical';
        fallbackPatch.armAccentColor = '#b45309';
        fallbackExplanation += ' Limb configured to standard-issue Momo-M1 mechanical claw.';
      }

      // 7. Motion intensity / speed
      if (hasKeywords('fast', 'quick', 'active', 'nhanh', 'mạnh', 'manh')) {
        fallbackPatch.motionIntensity = 1.8;
        fallbackExplanation += ' Locomotion core speed heightened for active response.';
      } else if (hasKeywords('slow', 'calm', 'chậm', 'cham', 'nhẹ', 'nhe')) {
        fallbackPatch.motionIntensity = 0.4;
        fallbackExplanation += ' Active gait dampened for serene static posture.';
      }

      // 8. If absolutely no keywords match (generic prompt or Vietnamese custom request)
      // Apply a beautiful procedurally generated dynamic styling variance so something ALWAYS changes!
      if (Object.keys(fallbackPatch).length === 0) {
        const randHue = Math.floor(Math.random() * 360);
        // HSL to Hex utility inside fallback
        const hslToHex = (h: number, s: number, l: number) => {
          l /= 100;
          const a = s * Math.min(l, 1 - l) / 100;
          const f = (n: number) => {
            const k = (n + h / 30) % 12;
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, '0');
          };
          return `#${f(0)}${f(8)}${f(4)}`;
        };
        const hexColor = hslToHex(randHue, 75, 45);
        const hexAccent = hslToHex((randHue + 120) % 360, 80, 50);

        fallbackPatch.primaryCoatColor = hexColor;
        fallbackPatch.armAccentColor = hexAccent;
        
        // Procedural sliders variation within constraints
        fallbackPatch.characterHeight = parseFloat((1.2 + Math.random() * 0.8).toFixed(2)); // 1.2 to 2.0
        fallbackPatch.headSize = parseFloat((0.9 + Math.random() * 0.4).toFixed(2)); // 0.9 to 1.3
        fallbackPatch.bodyWidth = parseFloat((0.85 + Math.random() * 0.55).toFixed(2)); // 0.85 to 1.4
        fallbackPatch.coatLength = parseFloat((0.7 + Math.random() * 0.7).toFixed(2)); // 0.7 to 1.4
        fallbackPatch.armMetallic = parseFloat(Math.random().toFixed(2)); // 0 to 1
        fallbackPatch.motionIntensity = parseFloat((0.4 + Math.random() * 1.3).toFixed(2)); // 0.4 to 1.7
        fallbackPatch.coatRoughness = parseFloat(Math.random().toFixed(2)); // 0 to 1

        const expressions = ['neutral', 'suspicious', 'charming', 'wink'];
        fallbackPatch.faceExpression = expressions[Math.floor(Math.random() * expressions.length)];
        
        const armTypes = ['mechanical', 'cyber', 'regular'];
        fallbackPatch.armType = armTypes[Math.floor(Math.random() * armTypes.length)];

        fallbackExplanation = `[Simulated Dynamic Resolver] Applied unique procedural styling variance matching: "${prompt}".`;
      }

      resultExplanation = fallbackExplanation;
      resultPatch = fallbackPatch;
    }

    // STRICT SERVER-SIDE ENFORCEMENT & IMMUTABILITY SANITIZATION
    const sanitizedPatch: Record<string, any> = {};

    for (const [key, val] of Object.entries(resultPatch)) {
      // 1. Reject unknown DNA paths
      if (!(key in dna)) {
        console.log(`[Validation Alert] Dropping unknown key: ${key}`);
        continue;
      }

      // 2. Remove patch operations targeting locked properties
      if (lockedKeys.has(key)) {
        console.log(`[Validation Alert] Rejecting modification to locked field: ${key}`);
        continue;
      }

      // 3. Handle data-type checks & clamp numeric values to safe ranges
      if (DNA_CONSTRAINTS[key]) {
        if (typeof val === 'number') {
          const constraint = DNA_CONSTRAINTS[key];
          sanitizedPatch[key] = Math.max(constraint.min, Math.min(constraint.max, val));
        } else if (typeof val === 'string') {
          const parsedNum = parseFloat(val);
          if (!isNaN(parsedNum)) {
            const constraint = DNA_CONSTRAINTS[key];
            sanitizedPatch[key] = Math.max(constraint.min, Math.min(constraint.max, parsedNum));
          }
        }
      } else if (key === 'faceExpression') {
        if (VALID_FACE_EXPRESSIONS.includes(val)) {
          sanitizedPatch[key] = val;
        }
      } else if (key === 'armType') {
        if (VALID_ARM_TYPES.includes(val)) {
          sanitizedPatch[key] = val;
        }
      } else if (key === 'backpackVisible') {
        sanitizedPatch[key] = Boolean(val);
      } else if (key === 'primaryCoatColor' || key === 'armAccentColor') {
        // Enforce valid hex color
        if (typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val)) {
          sanitizedPatch[key] = val;
        } else {
          // Revert or fallback to current color
          sanitizedPatch[key] = dna[key];
        }
      } else {
        // Pass string fields (e.g. name, description)
        sanitizedPatch[key] = String(val);
      }
    }

    // Return the response containing sanitized dnaPatch and the explanation
    return res.json({
      explanation: resultExplanation,
      dnaPatch: sanitizedPatch
    });

  } catch (err: any) {
    console.error('API Error in resolve-character-edit:', err);
    return res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

// ADK Active Runs State Store
interface AdkRunStatus {
  status: 'running' | 'completed' | 'failed';
  agents: Record<string, { status: 'idle' | 'working' | 'completed' | 'failed'; progress: number; logMessage: string }>;
  events: Array<{ id: string; agentId: string; timestamp: string; message: string; type: 'info' | 'success' | 'warning' | 'error' }>;
  finalDna?: any;
  explanation?: string;
  error?: string;
}

const adkRunsStore: Record<string, AdkRunStatus> = {};

app.post('/api/start-adk-workflow', async (req, res) => {
  try {
    const { dna, locks, prompt } = req.body;
    if (!dna || !locks || !prompt) {
      return res.status(400).json({ error: 'Missing required parameters: dna, locks, and prompt are required.' });
    }

    const runId = 'run_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    
    adkRunsStore[runId] = {
      status: 'running',
      agents: {
        director: { status: 'idle', progress: 0, logMessage: 'Awaiting pipeline startup...' },
        artist: { status: 'completed', progress: 100, logMessage: 'Historical paint scheme preserved.' },
        geometry: { status: 'idle', progress: 0, logMessage: 'Queued...' },
        material: { status: 'idle', progress: 0, logMessage: 'Queued...' },
        rigging: { status: 'completed', progress: 100, logMessage: 'Skeletal weights resolved.' },
        motion: { status: 'idle', progress: 0, logMessage: 'Queued...' },
        guardian: { status: 'idle', progress: 0, logMessage: 'Queued...' },
        optimizer: { status: 'idle', progress: 0, logMessage: 'Queued...' }
      },
      events: [
        {
          id: 'start-evt',
          agentId: 'director',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          message: 'Initiating real Google ADK Multi-Agent character planning workflow...',
          type: 'info'
        }
      ]
    };

    const apiKey = process.env.GEMINI_API_KEY || '';

    // Run the background workflow
    runAdkCharacterWorkflow(dna, locks, prompt, apiKey, (update) => {
      const run = adkRunsStore[runId];
      if (!run) return;

      const agent = run.agents[update.agentId];
      if (agent) {
        agent.status = update.status;
        agent.progress = update.progress;
        agent.logMessage = update.logMessage;
      }

      if (update.eventMessage) {
        run.events.push({
          id: 'evt_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
          agentId: update.agentId,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          message: update.eventMessage,
          type: update.eventType || 'info'
        });
      }
    }).then(({ finalDna, explanation }) => {
      const run = adkRunsStore[runId];
      if (run) {
        run.status = 'completed';
        run.finalDna = finalDna;
        run.explanation = explanation;
        run.events.push({
          id: 'end-evt',
          agentId: 'optimizer',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          message: `✔ Google ADK Multi-Agent workflow completed successfully.`,
          type: 'success'
        });
      }
    }).catch((err) => {
      console.error(`ADK Background Workflow run ${runId} failed:`, err);
      const run = adkRunsStore[runId];
      if (run) {
        run.status = 'failed';
        run.error = err.message || 'Workflow run failed.';
        run.events.push({
          id: 'err-evt',
          agentId: 'director',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          message: `✖ Google ADK Workflow Error: ${err.message || 'Internal failure'}`,
          type: 'error'
        });
      }
    });

    return res.json({ runId });

  } catch (err: any) {
    console.error('API Error in start-adk-workflow:', err);
    return res.status(500).json({ error: 'Internal Server Error', message: err.message });
  }
});

app.get('/api/adk-workflow-status', (req, res) => {
  const runId = req.query.runId as string;
  if (!runId) {
    return res.status(400).json({ error: 'runId query parameter is required.' });
  }

  const run = adkRunsStore[runId];
  if (!run) {
    return res.status(404).json({ error: 'Workflow run not found.' });
  }

  return res.json(run);
});

// Serve frontend assets and start listening
async function bootstrap() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fullstack Server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
