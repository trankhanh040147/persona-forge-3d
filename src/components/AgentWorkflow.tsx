/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  UserCheck, 
  Palette, 
  Box, 
  Sparkles, 
  Activity, 
  Compass, 
  ShieldAlert, 
  Cpu,
  Loader2,
  CheckCircle2,
  Dot
} from 'lucide-react';
import { AgentDefinition, AgentRunEvent } from '../types';

interface AgentWorkflowProps {
  agents: AgentDefinition[];
  events: AgentRunEvent[];
}

export function AgentWorkflow({ agents, events }: AgentWorkflowProps) {
  // Helper to map icon names to Lucide icons
  const renderAgentIcon = (iconName: string, status: string) => {
    const props = {
      className: `w-4 h-4 ${
        status === 'working' 
          ? 'text-blue-400 animate-pulse' 
          : status === 'completed' 
          ? 'text-emerald-400' 
          : 'text-neutral-500'
      }`
    };

    switch (iconName) {
      case 'UserCheck': return <UserCheck {...props} />;
      case 'Palette': return <Palette {...props} />;
      case 'Box': return <Box {...props} />;
      case 'Sparkles': return <Sparkles {...props} />;
      case 'Activity': return <Activity {...props} />;
      case 'Compass': return <Compass {...props} />;
      case 'ShieldAlert': return <ShieldAlert {...props} />;
      case 'Cpu': return <Cpu {...props} />;
      default: return <Sparkles {...props} />;
    }
  };

  return (
    <div className="w-full h-full bg-[#111111] flex flex-col overflow-hidden">
      {/* Panel Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between bg-[#111111]">
        <div>
          <h2 className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Agent Workflow</h2>
        </div>
        <div className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[9px] font-mono text-blue-400">
          STUDIO PIPELINE
        </div>
      </div>

      {/* Agents Grid/List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 custom-scrollbar">
        {agents.map((agent) => {
          const isWorking = agent.status === 'working';
          const isCompleted = agent.status === 'completed';
          
          return (
            <div 
              key={agent.id}
              className={`p-3 rounded-lg border transition-all duration-300 ${
                isWorking 
                  ? 'bg-blue-500/5 border-blue-500/20 shadow-sm shadow-blue-500/5' 
                  : isCompleted 
                  ? 'bg-neutral-800/30 border border-white/5' 
                  : 'bg-neutral-900/10 border-transparent opacity-40'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {/* Agent Icon badge */}
                <div className={`p-2 rounded-lg ${
                  isWorking 
                    ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' 
                    : isCompleted 
                    ? 'bg-emerald-500/5 text-emerald-500 border border-emerald-500/10' 
                    : 'bg-neutral-900 text-neutral-600'
                }`}>
                  {renderAgentIcon(agent.icon, agent.status)}
                </div>

                {/* Name & description */}
                <div className="flex-grow min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-white block truncate">{agent.name}</span>
                    
                    {/* Status badge */}
                    <div className="flex items-center">
                      {isWorking && (
                        <span className="flex items-center text-[10px] font-mono text-blue-400 gap-1 animate-pulse">
                          <Loader2 className="w-2.5 h-2.5 animate-spin text-blue-400" />
                          {agent.progress}%
                        </span>
                      )}
                      {isCompleted && (
                        <span className="flex items-center text-[10px] font-mono text-emerald-400 gap-0.5 uppercase">
                          COMPLETED
                        </span>
                      )}
                      {agent.status === 'idle' && (
                        <span className="text-[10px] font-mono text-neutral-600">QUEUED</span>
                      )}
                    </div>
                  </div>
                  <p className="text-[10px] text-neutral-500 block truncate font-mono mt-0.5">{agent.specialty}</p>
                </div>
              </div>

              {/* Progress Bar & Logs */}
              {(isWorking || isCompleted) && (
                <div className="mt-2.5 space-y-1.5">
                  <div className="w-full h-1 bg-neutral-900 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${
                        isWorking ? 'bg-blue-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${agent.progress}%` }}
                    />
                  </div>
                  {agent.logMessage && (
                    <div className="text-[9px] font-mono text-neutral-400 truncate bg-neutral-950 px-2 py-1 rounded border border-white/5">
                      {agent.logMessage}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Why Multi-Agent Explanation Panel */}
      <div className="mx-3.5 mb-2.5 p-3 rounded-lg border border-blue-500/10 bg-blue-500/5 space-y-1.5 shrink-0">
        <div className="flex items-center gap-1.5 text-blue-400 font-mono text-[9px] font-semibold tracking-wider uppercase">
          <Cpu className="w-3.5 h-3.5" />
          Why Multi-Agent Orchestration?
        </div>
        <p className="text-[9px] text-neutral-400 leading-normal font-mono">
          Direct single-prompt generation often breaks 3D integrity by violating character locks or producing illegal floating-point scales. 
          By separating concerns—Director plans, Parallel Agents sculpt/paint, and Guardian safeguards—we guarantee deterministic 3D compilation with zero regressions.
        </p>
      </div>

      {/* Workflow Event Logs Feed */}
      <div className="h-44 border-t border-white/5 bg-[#0C0C0C]/80 backdrop-blur-xl p-3 flex flex-col justify-between">
        <div className="text-[9px] font-mono tracking-wider text-neutral-500 uppercase mb-2">Live Compilation Logs</div>
        
        <div className="flex-grow overflow-y-auto space-y-1.5 text-[10px] font-mono custom-scrollbar pr-1">
          {events.length === 0 ? (
            <div className="text-neutral-600 italic text-[10px] text-center mt-4">
              Awaiting system compilation trigger...
            </div>
          ) : (
            events.map((evt) => {
              const colorMap = {
                info: 'text-neutral-400',
                success: 'text-emerald-400',
                warning: 'text-blue-400',
                error: 'text-rose-400',
              };
              
              return (
                <div key={evt.id} className="leading-relaxed flex items-start gap-1">
                  <span className="text-neutral-600 select-none text-[9px] mt-0.5 font-mono">[{evt.timestamp}]</span>
                  <span className={`${colorMap[evt.type]} break-words`}>
                    {evt.message}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
