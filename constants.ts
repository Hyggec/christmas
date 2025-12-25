// ==========================================
// USER CONFIGURATION AREA
// ==========================================

// ------------------------------------------
// 1. LOCAL PHOTOS
// ------------------------------------------
// Instructions:
// 1. Add your photo files (jpg/png) to the 'public' folder or 'src/assets' folder.
// 2. If in 'public', use paths like "/my-photo.jpg".
// 3. Or import them at the top: import photo1 from './assets/photo1.jpg';
// ------------------------------------------

export const LOCAL_PHOTOS = [
  // Placeholder random images (Replace these lines with your local paths)
  "/resources/img/1(1).jpg",
  "/resources/img/1(2).jpg",
  "/resources/img/1(3).jpg",
  "/resources/img/1(4).jpg",
  "/resources/img/1(5).jpg",
  "/resources/img/1(6).jpg",
  "/resources/img/1(7).jpg",
  "/resources/img/1(8).jpg",
  // Exam:
  // "/photos/my_family_photo.jpg",
];

// ------------------------------------------
// 2. LOCAL MUSIC
// ------------------------------------------
// Instructions:
// 1. Add your .mp3 file to the 'public' folder.
// 2. Replace the URL below with the string path (e.g., "/christmas_bgm.mp3").
// ------------------------------------------

// Current: Placeholder royalty-free track
export const LOCAL_MUSIC = "/resources/music/we-wish-you-a-merry-christmas-short-454802.mp3";

// ------------------------------------------
// 3. SCENE CONFIGURATION (DO NOT CHANGE TREE LOOK)
// ------------------------------------------
export const APP_CONFIG = {
  colors: {
    bg: 0x000000,
    champagneGold: 0xffd966,
    deepGreen: 0x03180a,
    accentRed: 0x990000
  },
  particles: {
    count: 1500,
    dustCount: 2500,
    treeHeight: 24,
    treeRadius: 8
  },
  snow: {
    count: 1500,
    range: 70,
    speed: 3.5,
    sizeBase: 0.12,
    sizeVar: 0.1
  },
  camera: {
    z: 50
  },
  interaction: {
    rotationSpeed: 1.4,
    grabRadius: 0.25
  }
};