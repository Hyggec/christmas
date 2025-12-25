import React, { useState } from 'react';
import { Experience } from './components/Experience';
import { UIOverlay } from './components/UIOverlay';
import { Loader } from './components/Loader';

const App: React.FC = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [musicTrigger, setMusicTrigger] = useState(0);
  const [replayTrigger, setReplayTrigger] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isCameraVisible, setIsCameraVisible] = useState(true);

  return (
    <>
      {/* Loader acts as a cover until 3D is ready */}
      {!isLoaded && <Loader />}
      
      {/* 3D Scene */}
      <Experience 
        setIsLoaded={setIsLoaded} 
        setMusicPlayingState={setIsMusicPlaying}
        musicTrigger={musicTrigger}
        replayTrigger={replayTrigger}
        cameraVisible={isCameraVisible}
      />
      
      {/* 
        UI Overlay: Mounted always to ensure DOM elements (like <video id="webcam-video">) 
        are available for the MediaPipe logic in Experience.tsx.
        Visibility is controlled via prop/CSS.
      */}
      <UIOverlay 
        visible={isLoaded}
        onToggleMusic={() => setMusicTrigger(prev => prev + 1)}
        onReplayMusic={() => setReplayTrigger(prev => prev + 1)}
        onToggleCamera={() => setIsCameraVisible(prev => !prev)}
        isMusicPlaying={isMusicPlaying}
        isCameraVisible={isCameraVisible}
      />
    </>
  );
};

export default App;