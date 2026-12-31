import React, { useState } from 'react';
import MouseStageTrainingGame from './MouseStageTrainingGame';
import CrossbowClickSpeedGame from './CrossbowClickSpeedGame';
import CrossbowBubbleGame from './CrossbowBubbleGame';
import { CrossbowMode } from './CrossbowModeBar';

interface CrossbowMasterGameProps {
  onExit: () => void;
  initialMode?: CrossbowMode;
}

const CrossbowMasterGame: React.FC<CrossbowMasterGameProps> = ({
  onExit,
  initialMode = 'stage_training',
}) => {
  const [activeMode, setActiveMode] = useState<CrossbowMode>(initialMode);

  return (
    <div
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}
      className="relative w-full h-full overflow-hidden bg-slate-950"
    >
      {activeMode === 'stage_training' && (
        <MouseStageTrainingGame
          key="stage_training"
          onExit={onExit}
          activeMode={activeMode}
          onChangeMode={setActiveMode}
        />
      )}
      {activeMode === 'click_speed' && (
        <CrossbowClickSpeedGame
          key="click_speed"
          onExit={onExit}
          activeMode={activeMode}
          onChangeMode={setActiveMode}
        />
      )}
      {activeMode === 'bubble_hunt' && (
        <CrossbowBubbleGame
          key="bubble_hunt"
          onExit={onExit}
          activeMode={activeMode}
          onChangeMode={setActiveMode}
        />
      )}
    </div>
  );
};

export default CrossbowMasterGame;
