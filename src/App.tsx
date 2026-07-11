/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  RotateCcw, 
  Download, 
  Workflow, 
  Cpu, 
  CheckCircle2, 
  SlidersHorizontal,
  X,
  AlertCircle
} from 'lucide-react';

import { 
  CharacterDNA, 
  CharacterLocks, 
  AgentDefinition, 
  AgentRunEvent, 
  CharacterVersion, 
  AnimationPreset 
} from './types';

import { 
  INITIAL_DNA_MOMO, 
  PRESET_DNA_RONIN, 
  PRESET_DNA_ALBIE, 
  INITIAL_LOCKS, 
  INITIAL_AGENTS, 
  INITIAL_VERSIONS 
} from './data/demoData';

import { ThreeViewport } from './components/ThreeViewport';
import { AgentWorkflow } from './components/AgentWorkflow';
import { CharacterDNAInspector } from './components/CharacterDNAInspector';
import { PromptComposer } from './components/PromptComposer';
import { VersionTimeline } from './components/VersionTimeline';

export default function App() {
  // Central State Layer
  const [dna, setDna] = useState<CharacterDNA>(INITIAL_DNA_MOMO);
  const [locks, setLocks] = useState<CharacterLocks>(INITIAL_LOCKS);
  const [agents, setAgents] = useState<AgentDefinition[]>(INITIAL_AGENTS);
  const [events, setEvents] = useState<AgentRunEvent[]>([]);
  const [versions, setVersions] = useState<CharacterVersion[]>(INITIAL_VERSIONS);
  const [currentVersionId, setCurrentVersionId] = useState<string>("v1");
  
  // Runtime configuration
  const [runtimeMode, setRuntimeMode] = useState<'demo' | 'adk'>('demo');
  const [adkError, setAdkError] = useState<string | null>(null);
  
  // Compare Mode state
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [compareVerA, setCompareVerA] = useState<string>("v1");
  const [compareVerB, setCompareVerB] = useState<string>("v1");
  
  // Viewport display configurations
  const [animationPreset, setAnimationPreset] = useState<AnimationPreset>('idle');
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  
  // Interactive Simulation states
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'info'>('success');

  // Trigger brief alert toasts safely
  const triggerToast = (msg: string, type: 'success' | 'info' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Reset character back to default Momo state
  const handleResetStudio = () => {
    if (isGenerating) return;
    setDna(INITIAL_DNA_MOMO);
    setLocks(INITIAL_LOCKS);
    setAgents(INITIAL_AGENTS);
    setVersions(INITIAL_VERSIONS);
    setCurrentVersionId("v1");
    setAnimationPreset('idle');
    setWireframe(false);
    setEvents([]);
    triggerToast("Studio reset. Momo restored as active character schema.", "info");
  };

  // Play Autopilot scripted sequence
  const handlePlayDemo = () => {
    if (isGenerating) return;
    const demoPrompt = "Upgrade Momo with high-intensity mechanical limbs, brilliant safety orange accent trim, and a tall skeletal height layout to enhance her field support capabilities.";
    triggerToast("Autopilot triggered! Initiating automated calibration workflow.", "success");
    handleGenerateCharacter(demoPrompt);
  };

  // Open compare modal with defaults
  const handleOpenCompare = () => {
    setCompareVerA(currentVersionId);
    const otherVer = versions.find(v => v.id !== currentVersionId);
    setCompareVerB(otherVer ? otherVer.id : currentVersionId);
    setIsCompareOpen(true);
  };

  // Export DNA file simulation
  const handleExportDNA = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ dna, locks }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${dna.name.toLowerCase().replace(/\s+/g, '_')}_dna.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    triggerToast(`DNA configuration for ${dna.name} exported successfully!`, "success");
  };

  // Roll back or select historic version from timeline
  const handleSelectVersion = (version: CharacterVersion) => {
    if (isGenerating) return;
    setDna(version.dna);
    setLocks(version.locks);
    setCurrentVersionId(version.id);
    triggerToast(`Restored character state checkpoint to ${version.version} (${version.name})`, "info");
  };

  // Perform multi-agent state compilation simulation
  const handleGenerateCharacter = (promptText: string, presetId?: string) => {
    if (isGenerating) return;
    setIsGenerating(true);
    setAnimationPreset('none'); // Stand still during calibration
    setAdkError(null); // Clear previous errors

    if (runtimeMode === 'adk') {
      // 1. Reset agent status & initialize compilation logs
      const clearedAgents = INITIAL_AGENTS.map(a => ({
        ...a,
        status: 'idle' as const,
        progress: 0,
        logMessage: "Standing by for real ADK instruction..."
      }));
      setAgents(clearedAgents);

      const startTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const initialEvents: AgentRunEvent[] = [
        {
          id: "start-evt",
          agentId: "director",
          timestamp: startTimestamp,
          message: "Initiating real Google ADK Multi-Agent character planning workflow...",
          type: 'info'
        }
      ];
      setEvents(initialEvents);

      // Call start-adk-workflow endpoint on server
      fetch('/api/start-adk-workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dna,
          locks,
          prompt: presetId ? `Load preset design: ${presetId}` : promptText
        })
      })
      .then(async (response) => {
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.message || `API returned status ${response.status}`);
        }
        const { runId } = await response.json();
        
        // Start short polling
        const pollInterval = setInterval(() => {
          fetch(`/api/adk-workflow-status?runId=${runId}`)
          .then(async (res) => {
            if (!res.ok) throw new Error('Failed to fetch ADK status');
            const runStatus = await res.json();
            
            // Update agents list
            const updatedAgents = INITIAL_AGENTS.map(a => {
              const state = runStatus.agents[a.id];
              if (state) {
                return {
                  ...a,
                  status: state.status,
                  progress: state.progress,
                  logMessage: state.logMessage
                };
              }
              return a;
            });
            setAgents(updatedAgents);
            
            // Update events
            setEvents(runStatus.events || []);

            if (runStatus.status === 'completed') {
              clearInterval(pollInterval);
              
              const finalDNA: CharacterDNA = runStatus.finalDna;
              setDna(finalDNA);

              // Append new checkpoint version to timeline
              const verNumber = `v${versions.length + 1}`;
              const activeLocksCount = Object.values(locks).filter(Boolean).length;
              const lockLabel = activeLocksCount > 0 ? ` (Locked x${activeLocksCount})` : '';
              const newVersion: CharacterVersion = {
                id: verNumber,
                version: verNumber,
                name: `${finalDNA.name}${lockLabel}`,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                prompt: promptText,
                dna: finalDNA,
                locks: { ...locks }
              };

              setVersions(prev => [...prev, newVersion]);
              setCurrentVersionId(verNumber);
              setIsGenerating(false);
              setAnimationPreset('idle'); // Resume breathing loops
              triggerToast(`Character forged! Version ${verNumber} loaded via ADK.`, "success");
            } else if (runStatus.status === 'failed') {
              clearInterval(pollInterval);
              setIsGenerating(false);
              setAnimationPreset('idle');
              setAdkError(runStatus.error || 'ADK workflow execution failed.');
              triggerToast("ADK Workflow failed to complete.", "info");
            }
          })
          .catch((err) => {
            console.error("Polling error:", err);
            clearInterval(pollInterval);
            setIsGenerating(false);
            setAnimationPreset('idle');
            setAdkError(err.message || 'Network polling error.');
            triggerToast("ADK Polling failed.", "info");
          });
        }, 800);

      })
      .catch((err) => {
        console.error("Error starting ADK workflow:", err);
        setIsGenerating(false);
        setAnimationPreset('idle');
        setAdkError(err.message || 'Failed to start ADK workflow on server.');
        triggerToast("Failed to initialize Google ADK workflow.", "info");
      });

      return;
    }

    // 1. Reset agent status & initialize compilation logs
    const clearedAgents = INITIAL_AGENTS.map(a => ({
      ...a,
      status: 'idle' as const,
      progress: 0,
      logMessage: "Standing by for director instruction..."
    }));
    setAgents(clearedAgents);

    const startTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const initialEvents: AgentRunEvent[] = [
      {
        id: "start-evt",
        agentId: "director",
        timestamp: startTimestamp,
        message: "Initiating multi-agent procedural synthesis...",
        type: 'info'
      }
    ];
    setEvents(initialEvents);

    // Call the server Edit Resolver API in parallel to starting simulation steps
    const apiPromise = fetch('/api/resolve-character-edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dna,
        locks,
        prompt: presetId ? `Load preset design: ${presetId}` : promptText
      })
    })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }
      const data = await response.json();
      return {
        patchResult: data.dnaPatch || {},
        resolvedExplanation: data.explanation || ''
      };
    })
    .catch((apiErr) => {
      console.warn('Backend edit resolver API unavailable, falling back to local procedural simulation:', apiErr);
      
      const textLower = promptText.toLowerCase();
      let targetDNA = INITIAL_DNA_MOMO;
      
      if (presetId === 'ronin' || textLower.includes('cyber') || textLower.includes('ronin') || textLower.includes('bounty')) {
        targetDNA = PRESET_DNA_RONIN;
      } else if (presetId === 'albie' || textLower.includes('alchemist') || textLower.includes('clockwork') || textLower.includes('albie')) {
        targetDNA = PRESET_DNA_ALBIE;
      } else {
        // Safe variance
        targetDNA = {
          ...INITIAL_DNA_MOMO,
          headSize: 1.0 + (Math.random() * 0.4 - 0.2),
          bodyWidth: 1.0 + (Math.random() * 0.4 - 0.2),
          characterHeight: 1.2 + (Math.random() * 0.6 - 0.3),
          coatLength: 0.9 + (Math.random() * 0.5 - 0.25),
          armMetallic: 0.7 + (Math.random() * 0.3),
          motionIntensity: 0.8 + (Math.random() * 0.8),
          faceExpression: (Math.random() > 0.5 ? 'wink' : 'suspicious'),
          awkwardness: 1.0 + (Math.random() * 0.8 - 0.4)
        };
      }

      // Apply locks locally for the backup flow
      const fallbackDNA: CharacterDNA = {
        name: locks.identity ? dna.name : targetDNA.name,
        description: locks.identity ? dna.description : targetDNA.description,
        headSize: locks.body ? dna.headSize : targetDNA.headSize,
        bodyWidth: locks.body ? dna.bodyWidth : targetDNA.bodyWidth,
        characterHeight: locks.body ? dna.characterHeight : targetDNA.characterHeight,
        backpackSize: locks.body ? dna.backpackSize : targetDNA.backpackSize,
        backpackVisible: locks.body ? dna.backpackVisible : targetDNA.backpackVisible,
        faceExpression: locks.face ? dna.faceExpression : targetDNA.faceExpression,
        headYOffset: locks.face ? dna.headYOffset : targetDNA.headYOffset,
        eyeSize: locks.face ? dna.eyeSize : targetDNA.eyeSize,
        coatLength: locks.clothing ? dna.coatLength : targetDNA.coatLength,
        coatWidth: locks.clothing ? dna.coatWidth : targetDNA.coatWidth,
        coatRoughness: locks.clothing ? dna.coatRoughness : targetDNA.coatRoughness,
        primaryCoatColor: locks.clothing ? dna.primaryCoatColor : targetDNA.primaryCoatColor,
        armType: locks.arm ? dna.armType : targetDNA.armType,
        armMetallic: locks.arm ? dna.armMetallic : targetDNA.armMetallic,
        armLength: locks.arm ? dna.armLength : targetDNA.armLength,
        armBulk: locks.arm ? dna.armBulk : targetDNA.armBulk,
        armAccentColor: locks.arm ? dna.armAccentColor : targetDNA.armAccentColor,
        legLength: locks.body ? dna.legLength : targetDNA.legLength,
        legStance: locks.body ? dna.legStance : targetDNA.legStance,
        motionIntensity: locks.motion ? dna.motionIntensity : targetDNA.motionIntensity,
        awkwardness: locks.motion ? dna.awkwardness : targetDNA.awkwardness
      };

      const patchResult: Record<string, any> = {};
      // Fill patchResult with keys that differ
      Object.keys(fallbackDNA).forEach(k => {
        const key = k as keyof CharacterDNA;
        if (fallbackDNA[key] !== dna[key]) {
          patchResult[key] = fallbackDNA[key];
        }
      });
      return {
        patchResult,
        resolvedExplanation: 'Synthesized procedural updates offline due to API offline state.'
      };
    });

    // 2. Sequential simulation chain (4.5 seconds of multi-agent collaboration)
    let currentAgentIndex = 0;
    
    const runSimulationStep = () => {
      if (currentAgentIndex >= INITIAL_AGENTS.length) {
        // Synthesis completed! Wait for background API call to resolve to get the final DNA
        apiPromise.then(({ patchResult, resolvedExplanation }) => {
          const finalDNA: CharacterDNA = {
            ...dna,
            ...patchResult
          };

          setDna(finalDNA);

          // Append new checkpoint version to timeline
          const verNumber = `v${versions.length + 1}`;
          const activeLocksCount = Object.values(locks).filter(Boolean).length;
          const lockLabel = activeLocksCount > 0 ? ` (Locked x${activeLocksCount})` : '';
          const newVersion: CharacterVersion = {
            id: verNumber,
            version: verNumber,
            name: `${finalDNA.name}${lockLabel}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            prompt: promptText,
            dna: finalDNA,
            locks: { ...locks }
          };

          setVersions(prev => [...prev, newVersion]);
          setCurrentVersionId(verNumber);
          
          // Finalize agents statuses
          setAgents(prev => prev.map(a => ({ ...a, status: 'completed', progress: 100 })));
          
          // Append completion log
          const finishTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          setEvents(prev => [
            ...prev,
            {
              id: `finish-evt`,
              agentId: "optimizer",
              timestamp: finishTimestamp,
              message: `✔ ${resolvedExplanation || 'DNA Compiled successfully.'} Version ${verNumber} active.`,
              type: 'success'
            }
          ]);

          setIsGenerating(false);
          setAnimationPreset('idle'); // Resume breathing loops
          triggerToast(`Character forged! Version ${verNumber} loaded.`, "success");
        }).catch((err) => {
          console.error("Critical error in generation finalization:", err);
          setIsGenerating(false);
          setAnimationPreset('idle');
          triggerToast("Critical compilation error.", "success");
        });
        return;
      }

      const activeAgent = clearedAgents[currentAgentIndex];
      
      // Mark current agent as working
      setAgents(prev => prev.map((a, i) => {
        if (i === currentAgentIndex) {
          return {
            ...a,
            status: 'working',
            progress: 35,
            logMessage: `Compiling procedural attributes...`
          };
        }
        // Keep previous as completed, subsequent as idle
        if (i < currentAgentIndex) return { ...a, status: 'completed', progress: 100 };
        return a;
      }));

      // Append working log event
      const stepTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setEvents(prev => [
        ...prev,
        {
          id: `step-working-${activeAgent.id}`,
          agentId: activeAgent.id,
          timestamp: stepTimestamp,
          message: `↳ [${activeAgent.name}] scanning parameters and constraints...`,
          type: 'info'
        }
      ]);

      // Complete agent task after short delay
      setTimeout(() => {
        setAgents(prev => prev.map((a, i) => {
          if (i === currentAgentIndex) {
            return {
              ...a,
              status: 'completed',
              progress: 100,
              logMessage: getAgentCompletionLog(a.id, locks)
            };
          }
          return a;
        }));

        const doneTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        // Check if locks altered their decision
        const lockCheckMsg = isFieldLockedForAgent(activeAgent.id, locks) 
          ? `[Locked] Preserved historical states.` 
          : `Synthesized fresh values successfully.`;

        setEvents(prev => [
          ...prev,
          {
            id: `step-done-${activeAgent.id}`,
            agentId: activeAgent.id,
            timestamp: doneTimestamp,
            message: `✔ [${activeAgent.name}] ${lockCheckMsg}`,
            type: 'success'
          }
        ]);

        currentAgentIndex++;
        // Schedule next step
        setTimeout(runSimulationStep, 450);
      }, 550);
    };

    // Kickstart recursive simulator steps
    setTimeout(runSimulationStep, 200);
  };

  return (
    <div className="min-h-screen bg-[#0C0C0C] text-[#E5E5E5] font-sans flex flex-col selection:bg-blue-500/20 selection:text-blue-400">
      
      {/* 1. TOP ACTIONS NAVIGATION BAR */}
      <header className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-[#0C0C0C] shrink-0 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          {/* Logo */}
          <div className="w-8 h-8 bg-white flex items-center justify-center rounded-md">
            <div className="w-4 h-4 bg-[#0C0C0C] rotate-45"></div>
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white uppercase">PersonaForge 3D</h1>
            <p className="text-[10px] text-neutral-500 uppercase tracking-widest">Professional Studio v1.0</p>
          </div>
        </div>

        {/* Current Character Status */}
        <div className="hidden lg:flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-400">Project:</span>
            <span className="text-xs font-semibold text-white">{dna.name}</span>
          </div>
          <div className="h-4 w-[1px] bg-white/10"></div>
          
          {/* Runtime Selector Toggle */}
          <div className="flex items-center gap-2 bg-neutral-900/60 p-1 rounded-md border border-white/5">
            <button
              onClick={() => setRuntimeMode('demo')}
              disabled={isGenerating}
              className={`px-2.5 py-0.5 text-[9px] font-mono rounded transition-all cursor-pointer ${
                runtimeMode === 'demo'
                  ? 'bg-[#18181b] text-white font-medium'
                  : 'text-neutral-500 hover:text-white'
              }`}
            >
              DEMO WORKFLOW
            </button>
            <button
              onClick={() => setRuntimeMode('adk')}
              disabled={isGenerating}
              className={`px-2.5 py-0.5 text-[9px] font-mono rounded transition-all flex items-center gap-1 cursor-pointer ${
                runtimeMode === 'adk'
                  ? 'bg-blue-600/20 text-blue-400 font-semibold border border-blue-500/25'
                  : 'text-neutral-500 hover:text-white'
              }`}
            >
              GOOGLE ADK
            </button>
          </div>

          <div className="h-4 w-[1px] bg-white/10"></div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-neutral-400">Version:</span>
            <span className="text-xs font-semibold text-blue-400 font-mono">{currentVersionId.toUpperCase()}</span>
          </div>
        </div>

        {/* Studio Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleResetStudio}
            disabled={isGenerating}
            className="text-[11px] font-medium text-neutral-400 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
            title="Reset active configuration to initial Momo specs"
          >
            Reset
          </button>
          
          <button
            onClick={handleExportDNA}
            className="text-[11px] font-medium bg-neutral-800 text-neutral-300 hover:bg-neutral-700 hover:text-white px-4 py-1.5 rounded transition-all border border-white/5 shadow-md cursor-pointer"
            title="Export forged DNA JSON schema file"
          >
            Export Asset
          </button>
        </div>
      </header>

      {/* 2. TOAST NOTIFICATION OVERLAY */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
          >
            <div className={`px-4 py-3 rounded-xl border shadow-xl flex items-center gap-2.5 backdrop-blur-md font-mono text-xs ${
              toastType === 'success'
                ? 'bg-neutral-900/95 border-emerald-500/30 text-emerald-400'
                : 'bg-neutral-900/95 border-blue-500/30 text-blue-400'
            }`}>
              {toastType === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-blue-400 shrink-0" />
              )}
              <span>{toastMessage}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. MAIN WORKSPACE */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden bg-[#0C0C0C]">
        
        {/* A. LEFT COLUMN: AGENT WORKFLOW PANEL */}
        <section className="col-span-1 md:col-span-4 lg:col-span-3 order-2 md:order-1 border-r border-white/5 flex flex-col h-[650px] md:h-auto bg-[#111111] overflow-hidden">
          <AgentWorkflow 
            agents={agents}
            events={events}
          />
        </section>

        {/* B. CENTER COLUMN: 3D VIEWPORT & PROMPT COMPOSER */}
        <section className="col-span-1 md:col-span-8 lg:col-span-6 order-1 md:order-2 flex flex-col h-full bg-[#0C0C0C] overflow-hidden">
          {/* Main 3D Stage container */}
          <div className="flex-grow min-h-[400px]">
            <ThreeViewport
              dna={dna}
              onChangeDNA={setDna}
              animationPreset={animationPreset}
              setAnimationPreset={setAnimationPreset}
              wireframe={wireframe}
              setWireframe={setWireframe}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              locks={locks}
            />
          </div>

          {/* Bottom Prompt box */}
          <PromptComposer
            onGenerate={handleGenerateCharacter}
            isGenerating={isGenerating}
            onPlayDemo={handlePlayDemo}
          />
        </section>

        {/* C. RIGHT COLUMN: DNA METRICS PARAMETER INSPECTOR */}
        <section className="col-span-1 md:col-span-12 lg:col-span-3 order-3 border-l border-white/5 bg-[#111111] flex flex-col h-[650px] lg:h-auto overflow-hidden">
          <CharacterDNAInspector
            dna={dna}
            onChangeDNA={setDna}
            locks={locks}
            onChangeLocks={setLocks}
            selectedRegion={selectedRegion}
          />
        </section>
      </main>

      {/* 4. FOOTER VERSION TIMELINE CHECKPOINTS */}
      <footer className="h-14 border-t border-white/5 bg-[#0C0C0C] flex items-center px-6 shrink-0 justify-between relative z-20 gap-4">
        <div className="flex-1 overflow-hidden">
          <VersionTimeline
            versions={versions}
            currentVersionId={currentVersionId}
            onSelectVersion={handleSelectVersion}
          />
        </div>
        <button
          onClick={handleOpenCompare}
          className="text-[10px] font-mono bg-blue-600/10 border border-blue-500/20 hover:border-blue-500/40 text-blue-400 px-3 py-1.5 rounded hover:bg-blue-600/20 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 uppercase tracking-wider font-semibold"
          title="Compare character DNA metrics across version checkpoints"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Compare Versions
        </button>
      </footer>

      {/* Compare Mode Modal overlay */}
      <AnimatePresence>
        {isCompareOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#111111] border border-white/10 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            >
              {/* Compare Modal Header */}
              <div className="p-4 border-b border-white/5 bg-[#141414] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-bold text-white uppercase font-mono tracking-wider">DNA COMPARE ENGINE</h3>
                </div>
                <button
                  onClick={() => setIsCompareOpen(false)}
                  className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Version Selectors */}
              <div className="grid grid-cols-2 gap-4 p-4 border-b border-white/5 bg-neutral-950/40">
                <div>
                  <label className="text-[10px] font-mono text-neutral-500 uppercase block mb-1">Version A (Left)</label>
                  <select
                    value={compareVerA}
                    onChange={(e) => setCompareVerA(e.target.value)}
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg p-2 text-xs text-white outline-none focus:border-blue-500/50 font-mono"
                  >
                    {versions.map(v => (
                      <option key={v.id} value={v.id}>{v.version} - {v.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-neutral-500 uppercase block mb-1">Version B (Right)</label>
                  <select
                    value={compareVerB}
                    onChange={(e) => setCompareVerB(e.target.value)}
                    className="w-full bg-neutral-900 border border-white/5 rounded-lg p-2 text-xs text-white outline-none focus:border-blue-500/50 font-mono"
                  >
                    {versions.map(v => (
                      <option key={v.id} value={v.id}>{v.version} - {v.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Side-by-Side Comparison Grid */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {(() => {
                  const verA = versions.find(v => v.id === compareVerA);
                  const verB = versions.find(v => v.id === compareVerB);

                  if (!verA || !verB) return <div className="text-neutral-500 text-xs font-mono">Select valid versions to compare.</div>;

                  // Define fields to compare
                  const COMPARE_FIELDS = [
                    { key: 'name', label: 'Character Name', category: 'Identity' },
                    { key: 'description', label: 'Concept Biography', category: 'Identity' },
                    
                    { key: 'headSize', label: 'Head Scale', category: 'Geometry', format: (v: any) => `${parseFloat(v).toFixed(2)}x` },
                    { key: 'headYOffset', label: 'Head Y Offset', category: 'Geometry', format: (v: any) => `${v > 0 ? '+' : ''}${parseFloat(v).toFixed(2)}m` },
                    { key: 'bodyWidth', label: 'Torso Chassis Width', category: 'Geometry', format: (v: any) => `${parseFloat(v).toFixed(2)}x` },
                    { key: 'characterHeight', label: 'Skeletal Height', category: 'Geometry', format: (v: any) => `${parseFloat(v).toFixed(2)}m` },
                    { key: 'backpackSize', label: 'Survival Pack Capacity', category: 'Geometry', format: (v: any) => `${parseFloat(v).toFixed(2)}x` },
                    { key: 'legLength', label: 'Limb Length (Legs)', category: 'Geometry', format: (v: any) => `${parseFloat(v).toFixed(2)}x` },
                    { key: 'legStance', label: 'Stance Width', category: 'Geometry', format: (v: any) => `${parseFloat(v).toFixed(2)}x` },
                    
                    { key: 'primaryCoatColor', label: 'Coat Paint Color', category: 'Materials', isColor: true },
                    { key: 'coatRoughness', label: 'Coat Roughness', category: 'Materials', format: (v: any) => `${Math.round(parseFloat(v) * 100)}%` },
                    { key: 'armMetallic', label: 'Alloy Metallic Level', category: 'Materials', format: (v: any) => `${Math.round(parseFloat(v) * 100)}%` },
                    { key: 'armAccentColor', label: 'Arm Accent Paint', category: 'Materials', isColor: true },
                    
                    { key: 'faceExpression', label: 'Visor Display Type', category: 'Kinematics' },
                    { key: 'armType', label: 'Limb Topology', category: 'Kinematics' },
                    { key: 'motionIntensity', label: 'Motion Intensity Amplitude', category: 'Kinematics', format: (v: any) => `${parseFloat(v).toFixed(2)}x` },
                    { key: 'awkwardness', label: 'Kinematic Awkwardness', category: 'Kinematics', format: (v: any) => `${parseFloat(v).toFixed(2)}x` },
                  ];

                  // Group fields by category
                  const categories = ['Identity', 'Geometry', 'Materials', 'Kinematics'];

                  return (
                    <div className="space-y-6">
                      {categories.map(cat => {
                        const catFields = COMPARE_FIELDS.filter(f => f.category === cat);
                        return (
                          <div key={cat} className="space-y-2">
                            <h4 className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-wider">{cat} Parameters</h4>
                            <div className="border border-white/5 rounded-lg overflow-hidden bg-neutral-900/10">
                              {catFields.map(field => {
                                const valA = (verA.dna as any)[field.key];
                                const valB = (verB.dna as any)[field.key];
                                const isDifferent = valA !== valB;

                                return (
                                  <div
                                    key={field.key}
                                    className={`grid grid-cols-12 gap-4 p-2.5 text-xs font-mono items-center border-b border-white/5 last:border-b-0 ${
                                      isDifferent ? 'bg-blue-500/5' : ''
                                    }`}
                                  >
                                    <div className="col-span-4 text-neutral-400 font-medium">{field.label}</div>
                                    
                                    {/* Val A */}
                                    <div className="col-span-4 text-left flex items-center gap-1.5">
                                      {field.isColor ? (
                                        <span className="flex items-center gap-1 text-white">
                                          <span className="w-3 h-3 rounded-full border border-white/10" style={{ backgroundColor: valA }}></span>
                                          {valA}
                                        </span>
                                      ) : (
                                        <span className={isDifferent ? 'text-blue-300 font-semibold' : 'text-neutral-300'}>
                                          {field.format ? field.format(valA) : String(valA)}
                                        </span>
                                      )}
                                    </div>

                                    {/* Val B */}
                                    <div className="col-span-4 text-left flex items-center gap-1.5">
                                      {field.isColor ? (
                                        <span className="flex items-center gap-1 text-white">
                                          <span className="w-3 h-3 rounded-full border border-white/10" style={{ backgroundColor: valB }}></span>
                                          {valB}
                                        </span>
                                      ) : (
                                        <span className={isDifferent ? 'text-amber-300 font-semibold' : 'text-neutral-300'}>
                                          {field.format ? field.format(valB) : String(valB)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                      
                      {/* Restore action strip */}
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                        <button
                          onClick={() => {
                            handleSelectVersion(verA);
                            setIsCompareOpen(false);
                          }}
                          className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold rounded-lg transition-all cursor-pointer"
                        >
                          RESTORE LEFT VERSION ({verA.version})
                        </button>
                        <button
                          onClick={() => {
                            handleSelectVersion(verB);
                            setIsCompareOpen(false);
                          }}
                          className="w-full py-2 bg-[#18181b] hover:bg-neutral-800 text-white font-mono text-xs font-bold rounded-lg transition-all border border-white/5 cursor-pointer"
                        >
                          RESTORE RIGHT VERSION ({verB.version})
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADK Failure Overlay */}
      <AnimatePresence>
        {adkError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[110] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#111111] border border-red-500/20 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl text-center"
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
                <AlertCircle className="w-6 h-6 text-red-500 animate-bounce" />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">ADK CALIBRATION REGRESSION</h3>
                <p className="text-xs text-neutral-400">The Google ADK multi-agent workflow encountered an unrecoverable model or session schema error during runtime compilation.</p>
              </div>

              <div className="p-3 bg-red-950/20 border border-red-500/10 rounded-lg text-[10px] font-mono text-red-400 text-left overflow-x-auto">
                <span className="font-bold">Error Trace:</span> {adkError}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => {
                    setAdkError(null);
                    // Trigger generate again
                    const textComposer = document.querySelector('textarea') as HTMLTextAreaElement | null;
                    if (textComposer) {
                      handleGenerateCharacter(textComposer.value);
                    }
                  }}
                  className="py-2 bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold rounded-lg transition-all cursor-pointer animate-pulse"
                >
                  RETRY ADK RUN
                </button>
                <button
                  onClick={() => {
                    setAdkError(null);
                    setRuntimeMode('demo');
                    triggerToast("Switched back to simulated demo pipeline.", "info");
                  }}
                  className="py-2 bg-neutral-800 hover:bg-neutral-700 text-white font-mono text-xs font-bold rounded-lg transition-all border border-white/5 cursor-pointer"
                >
                  USE DEMO WORKFLOW
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Utility mapper to render completion details dynamically
function getAgentCompletionLog(id: string, locks: CharacterLocks): string {
  switch (id) {
    case 'director':
      return locks.identity ? "Lore lock active: preserved original biography." : "DNA prompt parsed: layout boundaries mapped.";
    case 'artist':
      return locks.clothing ? "Clothing lock active: preserved yellow vinyl hue." : "Color schema resolved & synced.";
    case 'geometry':
      return locks.body ? "Body geometry locked: preserved original proportions." : "Limb nodes transformed, vertices welded.";
    case 'material':
      return locks.materials ? "Material locks active: roughness profile intact." : "Applied glossy coat shaders & polished copper alloy.";
    case 'rigging':
      return "Skeletal rotational weights bounded successfully.";
    case 'motion':
      return locks.motion ? "Preserved active speed limit." : "Dynamics frequency set.";
    case 'guardian':
      return "Locks checked, compliance metrics validation complete.";
    case 'optimizer':
      return "Drawcalls optimized. WebGL meshes synthesized.";
    default:
      return "Node operations executed successfully.";
  }
}

// Helper to check if any field under that agent is locked
function isFieldLockedForAgent(id: string, locks: CharacterLocks): boolean {
  if (id === 'director' && locks.identity) return true;
  if (id === 'artist' && locks.clothing) return true;
  if (id === 'geometry' && locks.body) return true;
  if (id === 'material' && locks.materials) return true;
  if (id === 'motion' && locks.motion) return true;
  return false;
}
