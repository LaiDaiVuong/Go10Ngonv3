import React from 'react';
import HyperWarp3DGame from './HyperWarp3DGame';

interface TypingGameProps {
  onExit: () => void;
}

const TypingGame: React.FC<TypingGameProps> = ({ onExit }) => {
  return <HyperWarp3DGame onExit={onExit} />;
};

export default TypingGame;
