import React from 'react';

interface UIOverlayProps {
  onToggleMusic: () => void;
  onReplayMusic: () => void;
  onToggleCamera: () => void;
  isMusicPlaying: boolean;
  isCameraVisible: boolean;
  visible: boolean; // Control overall visibility
}

export const UIOverlay: React.FC<UIOverlayProps> = ({
  onToggleMusic,
  onReplayMusic,
  onToggleCamera,
  isMusicPlaying,
  isCameraVisible,
  visible
}) => {
  return (
    <div className={`transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      {/* Title */}
      <div className="absolute top-[10%] left-1/2 -translate-x-1/2 text-center pointer-events-none select-none z-40">
        <h1 className="text-[#fceea7] text-[3rem] md:text-[4rem] font-['Ma_Shan_Zheng'] drop-shadow-[0_0_30px_rgba(255,255,255,0.2)] leading-tight">
          Merry
        </h1>
        <h1 className="text-[#fceea7] text-[3rem] md:text-[4rem] font-['Ma_Shan_Zheng'] drop-shadow-[0_0_30px_rgba(255,255,255,0.2)] leading-tight">
          Christmas
        </h1>
      </div>

      {/* Top Right Controls */}
      <div className="absolute top-4 right-4 z-50 flex flex-col gap-2 items-end pointer-events-auto">
        <button
          onClick={() => {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen();
            else document.exitFullscreen();
          }}
          className="bg-white/5 backdrop-blur-md border border-[#d4af37]/30 text-[#d4af37] px-3 py-1.5 rounded text-xs uppercase hover:bg-[#d4af37]/20 transition-all duration-300"
        >
          ⛶ Fullscreen
        </button>
      </div>

      {/* Left Sidebar - STRICTLY INSTRUCTIONS ONLY */}
      <div className="absolute top-4 left-4 w-[220px] z-40 flex flex-col gap-2 pointer-events-none">
        <div className="bg-black/60 backdrop-blur-xl border border-white/10 p-4 rounded-xl pointer-events-auto shadow-2xl">
          <div className="text-[#fff1c1] font-bold text-sm border-b border-[#d4af37]/30 pb-2 mb-3 tracking-widest text-center font-['SimSun']">
            操作指南 (Instructions)
          </div>
          
          <div className="flex flex-col gap-3">
             {/* Key Bindings */}
             <div>
                <div className="text-[#b0b0b5] text-[10px] font-bold uppercase mb-1 tracking-wider">键盘 Keyboard</div>
                <div className="grid grid-cols-3 gap-2 text-[10px] text-[#d4af37]">
                   <div className="bg-white/5 p-1 rounded text-center border border-white/10">Space</div>
                   <div className="col-span-2 flex items-center text-gray-400">聚合 (Tree Form)</div>
                   
                   <div className="bg-white/5 p-1 rounded text-center border border-white/10">Z</div>
                   <div className="col-span-2 flex items-center text-gray-400">散开 (Nebula Form)</div>
                   
                   <div className="bg-white/5 p-1 rounded text-center border border-white/10">X</div>
                   <div className="col-span-2 flex items-center text-gray-400">抓取照片 (Grab Photo)</div>
                   
                   <div className="bg-white/5 p-1 rounded text-center border border-white/10">Arrows</div>
                   <div className="col-span-2 flex items-center text-gray-400">旋转视角 (Rotate)</div>
                </div>
             </div>
             
             {/* Gesture Instructions */}
             <div>
                 <div className="text-[#b0b0b5] text-[10px] font-bold uppercase mb-1 tracking-wider">手势 Gesture</div>
                 <div className="text-[10px] text-gray-500 leading-snug">
                     开启摄像头后：
                     <br/>• <span className="text-[#d4af37]">捏合手指</span>：抓取最近的照片
                     <br/>• <span className="text-[#d4af37]">张开手掌</span>：散开粒子
                     <br/>• <span className="text-[#d4af37]">握拳/靠拢</span>：聚合圣诞树
                 </div>
             </div>
          </div>
        </div>
      </div>

      {/* Bottom Right - Webcam & Media */}
      <div className="absolute bottom-4 right-4 z-40 flex flex-col gap-2 items-end pointer-events-auto">
        {/* Webcam Preview */}
        <div 
            className={`w-[160px] h-[120px] border border-[#d4af37]/50 rounded overflow-hidden bg-black shadow-[0_0_20px_black] relative transition-all duration-500 ${isCameraVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
        >
            <video id="webcam-video" className="hidden" autoPlay playsInline muted></video>
            <canvas id="webcam-canvas" width="320" height="240" className="w-full h-full object-cover scale-x-[-1]"></canvas>
            <div id="cam-status" className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-900 shadow-[0_0_4px_red] transition-colors duration-300"></div>
        </div>

        {/* Media Buttons */}
        <div className="flex gap-2">
            <button
                onClick={onToggleCamera}
                className="bg-black/60 backdrop-blur-md border border-[#d4af37]/30 text-[#d4af37] w-8 h-8 rounded flex items-center justify-center hover:bg-[#d4af37]/20 transition-all"
                title="Switch Camera"
            >
                📷
            </button>
            <button
                onClick={onReplayMusic}
                className="bg-black/60 backdrop-blur-md border border-[#d4af37]/30 text-[#d4af37] w-8 h-8 rounded flex items-center justify-center hover:bg-[#d4af37]/20 transition-all"
                title="Replay Music"
            >
                ⟲
            </button>
            <button
                onClick={onToggleMusic}
                className="bg-black/60 backdrop-blur-md border border-[#d4af37]/30 text-[#d4af37] px-4 h-8 rounded flex items-center justify-center hover:bg-[#d4af37]/20 transition-all text-xs uppercase tracking-widest font-bold"
            >
                {isMusicPlaying ? "PAUSE" : "PLAY BGM"}
            </button>
        </div>
      </div>
      
      {/* Footer */}
      <div className="absolute bottom-2 w-full text-center pointer-events-none z-30">
        <span className="text-[#d4af37]/30 text-[9px] tracking-widest uppercase">Grand Luxury Tree • React v17.6.5</span>
      </div>
    </div>
  );
};