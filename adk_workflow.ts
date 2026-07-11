/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Gemini, 
  LlmAgent, 
  SequentialAgent, 
  ParallelAgent, 
  InMemoryRunner, 
  stringifyContent,
  Event
} from '@google/adk';

// Map of constraints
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
  awkwardness: { min: 0.0, max: 2.0 },
};

const VALID_FACE_EXPRESSIONS = ['neutral', 'suspicious', 'charming', 'wink'];
const VALID_ARM_TYPES = ['mechanical', 'cyber', 'regular'];

export function safeParseJson(str: any): any {
  if (typeof str !== 'string') return str;
  let clean = str.trim();
  if (clean.includes('```')) {
    const match = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (match && match[1]) {
      clean = match[1].trim();
    } else {
      clean = clean.replace(/```[a-zA-Z]*\n?/g, '').replace(/```/g, '').trim();
    }
  }
  try {
    return JSON.parse(clean);
  } catch (err) {
    console.warn('Failed to parse JSON string:', clean, err);
    return null;
  }
}

export interface AdkRunUpdate {
  agentId: string;
  progress: number;
  status: 'working' | 'completed' | 'failed';
  logMessage: string;
  eventMessage?: string;
  eventType?: 'info' | 'success' | 'warning' | 'error';
}

export async function runAdkCharacterWorkflow(
  dna: any,
  locks: any,
  prompt: string,
  apiKey: string,
  onUpdate: (update: AdkRunUpdate) => void
): Promise<{ finalDna: any; explanation: string }> {
  
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in secrets.');
  }

  // 1. Initialize modern Gemini model using @google/adk SDK
  const geminiModel = new Gemini({
    model: 'gemini-2.5-flash',
    apiKey: apiKey
  });

  // 2. CharacterDirectorAgent
  const directorAgent = new LlmAgent({
    name: 'CharacterDirectorAgent',
    model: geminiModel,
    instruction: `You are the CharacterDirectorAgent. Your role is to interpret the user's creative prompt: "${prompt}".
Analyze the current character DNA: ${JSON.stringify(dna)} and locks: ${JSON.stringify(locks)}.
Establish high-level changes and identity constraints that must be preserved.
Return a structured JSON with key "director_plan" describing:
- theme: string
- geometry_directives: string
- material_directives: string
- motion_directives: string
- identity_constraints: string`,
    outputKey: 'director_plan'
  });

  // 3. Parallel Planner Agents
  const geometryPlannerAgent = new LlmAgent({
    name: 'GeometryPlannerAgent',
    model: geminiModel,
    instruction: async (context) => {
      const stateObj = context.state.toRecord();
      const directorPlan = stateObj['director_plan'] || {};
      return `You are the GeometryPlannerAgent. Plan shape and proportion modifications.
Director plan: ${JSON.stringify(directorPlan)}.
Current DNA: ${JSON.stringify(dna)}.
Only modify the following supported geometry properties: headSize, bodyWidth, characterHeight, backpackSize, legLength, legStance, headYOffset.
Respect locks: ${JSON.stringify(locks)}.
Return a structured JSON with key "geometry_plan" containing updated property keys and their proposed numerical values.`;
    },
    outputKey: 'geometry_plan'
  });

  const materialPlannerAgent = new LlmAgent({
    name: 'MaterialPlannerAgent',
    model: geminiModel,
    instruction: async (context) => {
      const stateObj = context.state.toRecord();
      const directorPlan = stateObj['director_plan'] || {};
      return `You are the MaterialPlannerAgent. Plan color, metalness, roughness, and paint modifications.
Director plan: ${JSON.stringify(directorPlan)}.
Current DNA: ${JSON.stringify(dna)}.
Only modify the following supported material properties: primaryCoatColor, coatRoughness, armMetallic, armAccentColor.
Respect locked palette rules: ${JSON.stringify(locks)}.
Return a structured JSON with key "material_plan" containing updated color hexes or roughness floats.`;
    },
    outputKey: 'material_plan'
  });

  const motionPlannerAgent = new LlmAgent({
    name: 'MotionPlannerAgent',
    model: geminiModel,
    instruction: async (context) => {
      const stateObj = context.state.toRecord();
      const directorPlan = stateObj['director_plan'] || {};
      return `You are the MotionPlannerAgent. Plan movement style, speed, and walking animation modifications.
Director plan: ${JSON.stringify(directorPlan)}.
Current DNA: ${JSON.stringify(dna)}.
Only modify the following supported motion properties: motionIntensity, awkwardness.
Respect movement locks: ${JSON.stringify(locks)}.
Return a structured JSON with key "motion_plan" containing motion intensity or awkwardness values.`;
    },
    outputKey: 'motion_plan'
  });

  // 4. Create the parallel agent shell
  const parallelPlanners = new ParallelAgent({
    name: 'ParallelPlanners',
    subAgents: [geometryPlannerAgent, materialPlannerAgent, motionPlannerAgent]
  });

  // 5. IdentityGuardianAgent
  const identityGuardianAgent = new LlmAgent({
    name: 'IdentityGuardianAgent',
    model: geminiModel,
    instruction: async (context) => {
      const stateObj = context.state.toRecord();
      const geoPlan = stateObj['geometry_plan'] || {};
      const matPlan = stateObj['material_plan'] || {};
      const motPlan = stateObj['motion_plan'] || {};
      return `You are the IdentityGuardianAgent. Compare the proposed changes from:
Geometry plan: ${JSON.stringify(geoPlan)}
Material plan: ${JSON.stringify(matPlan)}
Motion plan: ${JSON.stringify(motPlan)}
with the active locks: ${JSON.stringify(locks)}.

Locked properties mapping constraints:
- identity: name, description
- body: headSize, bodyWidth, characterHeight, backpackSize, legLength, legStance
- face: eyeSize, faceExpression, headYOffset
- clothing: coatLength, coatWidth, primaryCoatColor, coatRoughness
- arm: armType, armMetallic, armLength, armBulk, armAccentColor
- materials: coatRoughness, armMetallic
- motion: motionIntensity, awkwardness

If any proposed change targets a locked property, you MUST reject that specific modification and list it in 'conflicts'.
Consolidate all other allowed/unlocked modifications into a single cohesive 'safe_patch' object.
Return a structured JSON with key "identity_review" containing:
- conflicts: string[] (reasons for rejection)
- safe_patch: object (unlocked changes only)`;
    },
    outputKey: 'identity_review'
  });

  // 6. WebOptimizerAgent
  const webOptimizerAgent = new LlmAgent({
    name: 'WebOptimizerAgent',
    model: geminiModel,
    instruction: async (context) => {
      const stateObj = context.state.toRecord();
      const review = stateObj['identity_review'] || {};
      return `You are the WebOptimizerAgent. Your role is to perform final performance, range, and type checking on the consolidated 'safe_patch':
${JSON.stringify(review)}

Enforce these strict ranges and data types:
- headSize: 0.8 to 1.5
- headYOffset: -0.2 to 0.2
- eyeSize: 0.5 to 1.5
- bodyWidth: 0.8 to 1.5
- characterHeight: 1.2 to 2.2
- backpackSize: 0.5 to 1.5
- coatLength: 0.6 to 1.6
- coatWidth: 0.8 to 1.5
- coatRoughness: 0.0 to 1.0
- armMetallic: 0.0 to 1.0
- armLength: 0.8 to 1.5
- armBulk: 0.8 to 1.5
- legLength: 0.8 to 1.5
- legStance: 0.8 to 1.5
- motionIntensity: 0.0 to 2.0
- awkwardness: 0.0 to 2.0
- faceExpression: one of ${JSON.stringify(VALID_FACE_EXPRESSIONS)}
- armType: one of ${JSON.stringify(VALID_ARM_TYPES)}
- backpackVisible: boolean
- primaryCoatColor & armAccentColor: must be valid hex color string

If any value is outside these constraints, clamp it to the nearest boundary.
Produce a final validated edit plan.
Return a structured JSON with key "final_plan" containing:
- explanation: string (describing what changes were safe to apply, acknowledging any locks bypassed or respected)
- dnaPatch: object (the final safe parameters to patch)`;
    },
    outputKey: 'final_plan'
  });

  // 7. Orchestrate Sequential pipeline
  const rootAgent = new SequentialAgent({
    name: 'PersonaForgeWorkflow',
    subAgents: [
      directorAgent,
      parallelPlanners,
      identityGuardianAgent,
      webOptimizerAgent
    ]
  });

  // 8. Run workflow using InMemoryRunner
  const runner = new InMemoryRunner({
    appName: 'PersonaForgeStudio',
    agent: rootAgent
  });

  const userId = 'adk_user';
  const sessionId = 'adk_session_' + Date.now();

  // We progressively track current working state
  const activeAgentTrack: Record<string, boolean> = {};

  // Kickoff execution
  onUpdate({
    agentId: 'director',
    progress: 10,
    status: 'working',
    logMessage: 'Initializing Google ADK character director...'
  });

  try {
    // Initialize/create the session in memory before starting execution
    await runner.sessionService.createSession({
      appName: 'PersonaForgeStudio',
      userId,
      sessionId,
      state: {
        director_plan: {},
        geometry_plan: {},
        material_plan: {},
        motion_plan: {},
        identity_review: {},
        final_plan: {}
      }
    });

    const generator = runner.runAsync({
      userId,
      sessionId,
      newMessage: { parts: [{ text: `Process prompt: ${prompt}` }] }
    });

    for await (const event of generator) {
      const author = event.author || '';
      const text = stringifyContent(event);

      if (!author) continue;

      // Map author names to our internal progress tracker
      if (author === 'CharacterDirectorAgent') {
        if (!activeAgentTrack['director']) {
          activeAgentTrack['director'] = true;
          onUpdate({
            agentId: 'director',
            progress: 30,
            status: 'working',
            logMessage: 'Director interpreting request constraints...',
            eventMessage: 'CharacterDirectorAgent started analyzing prompt and DNA locks.',
            eventType: 'info'
          });
        }
        if (text && text.includes('{')) {
          onUpdate({
            agentId: 'director',
            progress: 80,
            status: 'working',
            logMessage: 'Director synthesizing character DNA plan...',
            eventMessage: 'CharacterDirectorAgent produced baseline design direction.',
            eventType: 'success'
          });
        }
      } else if (author === 'GeometryPlannerAgent') {
        if (!activeAgentTrack['geometry']) {
          activeAgentTrack['geometry'] = true;
          // Director must be complete
          onUpdate({
            agentId: 'director',
            progress: 100,
            status: 'completed',
            logMessage: 'Director plan finalized.'
          });
          onUpdate({
            agentId: 'geometry',
            progress: 30,
            status: 'working',
            logMessage: 'Planning shape, sizes and skeletal properties...',
            eventMessage: 'GeometryPlannerAgent scanning bounding box proportions.',
            eventType: 'info'
          });
        }
      } else if (author === 'MaterialPlannerAgent') {
        if (!activeAgentTrack['material']) {
          activeAgentTrack['material'] = true;
          onUpdate({
            agentId: 'material',
            progress: 30,
            status: 'working',
            logMessage: 'Planning color palette, roughness and metallurgy...',
            eventMessage: 'MaterialPlannerAgent evaluating reflection shaders and hex profiles.',
            eventType: 'info'
          });
        }
      } else if (author === 'MotionPlannerAgent') {
        if (!activeAgentTrack['motion']) {
          activeAgentTrack['motion'] = true;
          onUpdate({
            agentId: 'motion',
            progress: 30,
            status: 'working',
            logMessage: 'Planning walking style gait and motion speeds...',
            eventMessage: 'MotionPlannerAgent configuring rotational dynamics.',
            eventType: 'info'
          });
        }
      } else if (author === 'IdentityGuardianAgent') {
        if (!activeAgentTrack['guardian']) {
          activeAgentTrack['guardian'] = true;
          // Planners are done
          onUpdate({
            agentId: 'geometry',
            progress: 100,
            status: 'completed',
            logMessage: 'Geometry design completed.'
          });
          onUpdate({
            agentId: 'material',
            progress: 100,
            status: 'completed',
            logMessage: 'Material paint layout finished.'
          });
          onUpdate({
            agentId: 'motion',
            progress: 100,
            status: 'completed',
            logMessage: 'Motion behaviors validated.'
          });

          onUpdate({
            agentId: 'guardian',
            progress: 40,
            status: 'working',
            logMessage: 'Validating safety, locks and design immutability...',
            eventMessage: 'IdentityGuardianAgent checking proposed updates against character locks.',
            eventType: 'info'
          });
        }
        if (text && text.includes('conflict')) {
          onUpdate({
            agentId: 'guardian',
            progress: 75,
            status: 'working',
            logMessage: 'Resolving lock conflicts...',
            eventMessage: 'IdentityGuardianAgent flagged lock conflicts and stripped illegal changes.',
            eventType: 'warning'
          });
        }
      } else if (author === 'WebOptimizerAgent') {
        if (!activeAgentTrack['optimizer']) {
          activeAgentTrack['optimizer'] = true;
          onUpdate({
            agentId: 'guardian',
            progress: 100,
            status: 'completed',
            logMessage: 'Guardian locks clearance approved.'
          });
          onUpdate({
            agentId: 'optimizer',
            progress: 30,
            status: 'working',
            logMessage: 'Validating boundaries and range clamps...',
            eventMessage: 'WebOptimizerAgent clamping ranges for stable 3D viewport rendering.',
            eventType: 'info'
          });
        }
      }
    }

    // Complete the final agent
    onUpdate({
      agentId: 'optimizer',
      progress: 100,
      status: 'completed',
      logMessage: 'WebGL mesh structures optimized.'
    });

    // 9. Fetch session state to extract the final validated plan
    const finalSession = await runner.sessionService.getSession({
      appName: 'PersonaForgeStudio',
      userId,
      sessionId
    });

    if (!finalSession) {
      throw new Error('ADK run session could not be retrieved from InMemorySessionService.');
    }

    const stateRecord = finalSession.state;
    let finalPlan = stateRecord['final_plan'] as any;

    if (typeof finalPlan === 'string') {
      finalPlan = safeParseJson(finalPlan);
    }

    // Fallback if finalPlan is missing or unpopulated
    if (!finalPlan || !finalPlan.dnaPatch) {
      // Let's inspect other output keys and try to build a patch
      console.warn('ADK final_plan was unpopulated, consolidating from raw review state.');
      const identityReview = stateRecord['identity_review'];
      let safePatch = {};
      if (identityReview) {
        let reviewObj = typeof identityReview === 'string' ? safeParseJson(identityReview) : identityReview;
        safePatch = (reviewObj && reviewObj.safe_patch) || {};
      }
      finalPlan = {
        explanation: 'Safely compiled DNA through locks consolidation.',
        dnaPatch: safePatch
      };
    }

    // Double check constraints of the patch on server side (deterministic tool boundary)
    const sanitizedPatch: Record<string, any> = {};
    const resultPatch = finalPlan.dnaPatch || {};

    // Determine locked fields based on active locks
    const lockedKeys = new Set<string>();
    const lockMapping: Record<string, string[]> = {
      identity: ['name', 'description'],
      body: ['headSize', 'bodyWidth', 'characterHeight', 'backpackSize', 'backpackVisible', 'legLength', 'legStance'],
      face: ['eyeSize', 'faceExpression', 'headYOffset'],
      clothing: ['coatLength', 'coatWidth', 'primaryCoatColor', 'coatRoughness'],
      arm: ['armType', 'armMetallic', 'armLength', 'armBulk', 'armAccentColor'],
      materials: ['coatRoughness', 'armMetallic'],
      motion: ['motionIntensity', 'awkwardness']
    };

    for (const [category, isLocked] of Object.entries(locks)) {
      if (isLocked && lockMapping[category]) {
        lockMapping[category].forEach(key => lockedKeys.add(key));
      }
    }

    for (const [key, val] of Object.entries(resultPatch)) {
      if (!(key in dna)) continue;
      if (lockedKeys.has(key)) {
        onUpdate({
          agentId: 'guardian',
          progress: 100,
          status: 'completed',
          logMessage: `Locked trait: bypassed change to '${key}'`,
          eventMessage: `[Guardian Warning] Blocked modification to locked parameter: '${key}'.`,
          eventType: 'warning'
        });
        continue;
      }

      if (DNA_CONSTRAINTS[key]) {
        if (typeof val === 'number') {
          sanitizedPatch[key] = Math.max(DNA_CONSTRAINTS[key].min, Math.min(DNA_CONSTRAINTS[key].max, val));
        } else if (typeof val === 'string') {
          const parsedNum = parseFloat(val);
          if (!isNaN(parsedNum)) {
            sanitizedPatch[key] = Math.max(DNA_CONSTRAINTS[key].min, Math.min(DNA_CONSTRAINTS[key].max, parsedNum));
          }
        }
      } else if (key === 'faceExpression') {
        if (VALID_FACE_EXPRESSIONS.includes(val as string)) {
          sanitizedPatch[key] = val;
        }
      } else if (key === 'armType') {
        if (VALID_ARM_TYPES.includes(val as string)) {
          sanitizedPatch[key] = val;
        }
      } else if (key === 'backpackVisible') {
        sanitizedPatch[key] = Boolean(val);
      } else if (key === 'primaryCoatColor' || key === 'armAccentColor') {
        if (typeof val === 'string' && /^#[0-9A-Fa-f]{6}$/.test(val)) {
          sanitizedPatch[key] = val;
        }
      } else {
        sanitizedPatch[key] = String(val);
      }
    }

    return {
      finalDna: {
        ...dna,
        ...sanitizedPatch
      },
      explanation: finalPlan.explanation || 'Character resolved with ADK multi-agent workflow.'
    };

  } catch (error: any) {
    console.error('Error executing ADK Multi-Agent workflow:', error);
    throw error;
  }
}
