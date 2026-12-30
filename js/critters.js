(function () {
  "use strict";

  const TILT = 0.40;
  const SIN_TILT = Math.sin(TILT);
  const COS_TILT = Math.cos(TILT);
  const SIZE = Math.min(screen.width, screen.height) < 620 ? 1.02 : 1.14;
  const PROP_SIZE = Math.min(screen.width, screen.height) < 620 ? 0.98 : 1.28;
  const MAX_CRITTERS = 40;
  const MAX_PROPS = 14;
  const AVOID_MIN_WIDTH = 760;

  const MOOD_DECAY = 0.38;
  const MOOD_PET = 4.2;
  const MOOD_EAT = 3.4;
  const MOOD_PLAY = 2.4;
  const MOOD_NUZZLE = 2.0;
  const FED_TIME = 16;
  const OBSTACLE_SELECTOR = ".section, .topbar, #critter-dock";
  const CHEWABLE_SELECTOR = ".section";
  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SPECIES = [
    {
      id: "cat", name: { en: "Cat", th: "แมว" },
      scale: 1.00, gait: "walk",
      color: { main: 0xf0b878, belly: 0xfff1de, inner: 0xffb3c6, nose: 0xff8fa3, dark: 0x8a5a33 },
      body: { w: 15, h: 13, d: 20 }, head: { r: 14, y: 25, z: -8 },
      snout: { r: 6.5, z: -11, y: -3 },
      ears: { type: "triangle", size: 7, spread: 8, tilt: 0.15 },
      eyes: { r: 2.6, spread: 6, y: 2, z: -12 },
      legs: { count: 4, len: 9, r: 2.6, spread: 7, front: 6, back: -7 },
      tail: { type: "long", len: 22, r: 1.8, curl: 0.9 },
      extras: ["whiskers"],
      trait: { speed: 78, curiosity: 0.7, energy: 0.6, naughty: 0.8 },
      variants: [
        { id: "ginger" },
        { id: "grey", color: { main: 0x9aa2ad, belly: 0xe8ecf1, dark: 0x5d646d } },
        { id: "black", color: { main: 0x3b3742, belly: 0x5a545f, dark: 0x201d25 } },
        { id: "white", color: { main: 0xfaf7f2, belly: 0xffffff, dark: 0xd8d2c8 } },
        { id: "siamese", color: { main: 0xe8dccb, belly: 0xfff8ec, dark: 0x5a4436 } },
        { id: "pink", color: { main: 0xf7c2d4, belly: 0xfff0f5, dark: 0xc2778f } }
      ]
    },
    {
      id: "shiba", name: { en: "Shiba", th: "ชิบะ" },
      scale: 1.05, gait: "walk",
      color: { main: 0xdb9b56, belly: 0xfff4e3, inner: 0xffc2ce, nose: 0x3a2b23, dark: 0x8a5a2b },
      body: { w: 16, h: 14, d: 21 }, head: { r: 14.5, y: 26, z: -8 },
      snout: { r: 7, z: -12, y: -3.5 },
      ears: { type: "triangle", size: 7.5, spread: 8.5, tilt: 0.1 },
      eyes: { r: 2.6, spread: 6.2, y: 2, z: -12.5 },
      legs: { count: 4, len: 9.5, r: 3, spread: 7.5, front: 6.5, back: -7 },
      tail: { type: "curl", len: 12, r: 4.2 },
      extras: ["browSpots"],
      trait: { speed: 88, curiosity: 1.0, energy: 0.85, naughty: 0.7 },
      variants: [
        { id: "red" },
        { id: "cream", color: { main: 0xf0dcc0, dark: 0xc0a887 } },
        { id: "black-tan", color: { main: 0x413a3a, belly: 0xe8d5bb, dark: 0x2a2525 } },
        { id: "sesame", color: { main: 0xb5814c, dark: 0x6b4526 } }
      ]
    },
    {
      id: "corgi", name: { en: "Corgi", th: "คอร์กี้" },
      scale: 1.0, gait: "waddle",
      color: { main: 0xe0a25c, belly: 0xfffaf2, inner: 0xffc2ce, nose: 0x3a2b23, dark: 0x9c6a30 },
      body: { w: 16, h: 12, d: 24 }, head: { r: 14, y: 20, z: -9 },
      snout: { r: 6.5, z: -12, y: -3 },
      ears: { type: "triangle", size: 9, spread: 9, tilt: 0.05 },
      eyes: { r: 2.6, spread: 6, y: 2, z: -12 },
      legs: { count: 4, len: 5, r: 3.2, spread: 8, front: 8, back: -8 },
      tail: { type: "puff", len: 6, r: 5 },
      extras: ["bellyPatch"],
      trait: { speed: 74, curiosity: 1.0, energy: 0.9, naughty: 0.85 },
      variants: [
        { id: "red" },
        { id: "sable", color: { main: 0xa87748, dark: 0x6d4a28 } },
        { id: "tri", color: { main: 0x3b3630, belly: 0xfffaf2, dark: 0xb5814c } }
      ]
    },
    {
      id: "rabbit", name: { en: "Rabbit", th: "กระต่าย" },
      scale: 0.95, gait: "hop",
      color: { main: 0xfdfbf7, belly: 0xffffff, inner: 0xffb0c4, nose: 0xff8fa3, dark: 0xd8cfc4 },
      body: { w: 13, h: 13, d: 16 }, head: { r: 12.5, y: 22, z: -7 },
      snout: { r: 5.5, z: -9.5, y: -3 },
      ears: { type: "long", size: 16, spread: 5, tilt: 0.12 },
      eyes: { r: 2.6, spread: 5.6, y: 2, z: -10.5 },
      legs: { count: 4, len: 6, r: 2.8, spread: 6.5, front: 5, back: -6 },
      tail: { type: "puff", len: 4, r: 4.5 },
      extras: ["whiskers"],
      trait: { speed: 96, curiosity: -0.6, energy: 1.0, naughty: 0.5 },
      variants: [
        { id: "white" },
        { id: "brown", color: { main: 0xb08968, belly: 0xf0e2d0, dark: 0x7a5a3d } },
        { id: "grey", color: { main: 0xb8bcc4, belly: 0xeef0f4, dark: 0x7d828b } },
        { id: "black", color: { main: 0x45414c, belly: 0x6b6572, dark: 0x2a2730 } },
        { id: "mint", color: { main: 0xd6f0e2, belly: 0xf2fff8, dark: 0x8fc4aa } }
      ]
    },
    {
      id: "hamster", name: { en: "Hamster", th: "แฮมสเตอร์" },
      scale: 0.8, gait: "scurry",
      color: { main: 0xe8b96b, belly: 0xfff6e4, inner: 0xffb0c4, nose: 0xff8fa3, dark: 0xc2924a },
      body: { w: 14, h: 13, d: 15 }, head: { r: 12, y: 19, z: -6 },
      snout: { r: 5.5, z: -9, y: -3 },
      ears: { type: "round", size: 4.5, spread: 8, tilt: 0.3 },
      eyes: { r: 2.6, spread: 5.4, y: 1.5, z: -10 },
      legs: { count: 4, len: 4, r: 2.4, spread: 6, front: 5, back: -5 },
      tail: { type: "puff", len: 3, r: 2.6 },
      extras: ["cheeks", "whiskers", "bellyPatch"],
      trait: { speed: 110, curiosity: -0.4, energy: 1.0, naughty: 0.9 },
      variants: [
        { id: "golden" },
        { id: "white", color: { main: 0xfaf6ee, dark: 0xd0c8b8 } },
        { id: "grey", color: { main: 0xb0b6bd, dark: 0x7b8189 } }
      ]
    },
    {
      id: "pig", name: { en: "Piglet", th: "หมูน้อย" },
      scale: 0.95, gait: "walk",
      color: { main: 0xf5a8b8, belly: 0xffd3dc, inner: 0xe8778d, nose: 0xe8778d, dark: 0xd97e91 },
      body: { w: 16, h: 13, d: 19 }, head: { r: 13, y: 21, z: -7 },
      snout: { r: 6, z: -11, y: -2, flat: true },
      ears: { type: "flop", size: 7, spread: 8, tilt: 0.5 },
      eyes: { r: 2.4, spread: 5.8, y: 2.5, z: -11 },
      legs: { count: 4, len: 6, r: 2.8, spread: 7, front: 6, back: -6.5 },
      tail: { type: "spring", len: 8, r: 3 },
      extras: ["snoutHoles"],
      trait: { speed: 62, curiosity: 0.6, energy: 0.6, naughty: 0.7 },
      variants: [
        { id: "pink" },
        { id: "spotted", color: { main: 0xe8c4b8, dark: 0x8a6b60 } },
        { id: "black", color: { main: 0x6b626b, belly: 0x8f858f, dark: 0x453f45 } }
      ]
    },

    {
      id: "redpanda", name: { en: "Red Panda", th: "แพนด้าแดง" },
      scale: 1.0, gait: "walk",
      color: { main: 0xc75b39, belly: 0x3c2822, inner: 0xfff2e4, nose: 0x2b1c16, dark: 0xfff2e4 },
      body: { w: 16, h: 14, d: 20 }, head: { r: 15, y: 24, z: -8 },
      snout: { r: 7, z: -12, y: -3.5 },
      ears: { type: "round", size: 6, spread: 11, tilt: 0.3 },
      eyes: { r: 2.7, spread: 6.4, y: 2, z: -13 },
      legs: { count: 4, len: 7.5, r: 3, spread: 7.5, front: 6, back: -7 },
      tail: { type: "bushy", len: 24, r: 5, curl: 0.35 },
      extras: ["faceMask", "tailRings"],
      trait: { speed: 66, curiosity: 0.5, energy: 0.5, naughty: 0.6 }
    },
    {
      id: "panda", name: { en: "Panda", th: "แพนด้า" },
      scale: 1.1, gait: "walk",
      color: { main: 0xfbfbfb, belly: 0xffffff, inner: 0x2a2a2e, nose: 0x2a2a2e, dark: 0x2a2a2e },
      body: { w: 18, h: 16, d: 20 }, head: { r: 16, y: 26, z: -7 },
      snout: { r: 7.5, z: -13, y: -4 },
      ears: { type: "round", size: 6.5, spread: 12, tilt: 0.25, color: 0x2a2a2e },
      eyes: { r: 2.8, spread: 7, y: 2, z: -14 },
      legs: { count: 4, len: 7, r: 3.6, spread: 8, front: 6.5, back: -7.5, color: 0x2a2a2e },
      tail: { type: "puff", len: 4, r: 3.5 },
      extras: ["eyePatches"],
      trait: { speed: 48, curiosity: 0.2, energy: 0.3, naughty: 0.4 }
    },
    {
      id: "fox", name: { en: "Fox", th: "จิ้งจอก" },
      scale: 1.0, gait: "walk",
      color: { main: 0xe8813c, belly: 0xfff3e2, inner: 0x3a2620, nose: 0x2b1c16, dark: 0x3a2620 },
      body: { w: 14, h: 12, d: 21 }, head: { r: 13.5, y: 24, z: -8 },
      snout: { r: 6, z: -13, y: -4, taper: true },
      ears: { type: "triangle", size: 10, spread: 8, tilt: 0.08 },
      eyes: { r: 2.5, spread: 6, y: 2, z: -12 },
      legs: { count: 4, len: 9.5, r: 2.6, spread: 7, front: 6.5, back: -7.5, color: 0x3a2620 },
      tail: { type: "bushy", len: 26, r: 5.5, curl: 0.5, tipColor: 0xfff3e2 },
      extras: ["whiskers"],
      trait: { speed: 92, curiosity: 0.8, energy: 0.85, naughty: 0.95 },
      variants: [
        { id: "red" },
        { id: "arctic", color: { main: 0xf4f6fa, belly: 0xffffff, dark: 0xbcc4d0 } },
        { id: "fennec", color: { main: 0xecd6ae, belly: 0xfff8ea, dark: 0xb59a72 } }
      ]
    },
    {
      id: "bear", name: { en: "Bear", th: "หมี" },
      scale: 1.12, gait: "walk",
      color: { main: 0xa2703f, belly: 0xd9b382, inner: 0xd9a98a, nose: 0x3a2b23, dark: 0x6f4a26 },
      body: { w: 18, h: 16, d: 21 }, head: { r: 15.5, y: 26, z: -7 },
      snout: { r: 8, z: -12.5, y: -4 },
      ears: { type: "round", size: 6, spread: 11, tilt: 0.25 },
      eyes: { r: 2.6, spread: 6.6, y: 2.5, z: -13.5 },
      legs: { count: 4, len: 7, r: 3.6, spread: 8, front: 6.5, back: -7.5 },
      tail: { type: "puff", len: 4, r: 3 },
      extras: ["bellyPatch"],
      trait: { speed: 54, curiosity: 0.3, energy: 0.4, naughty: 0.6 },
      variants: [
        { id: "brown" },
        { id: "polar", color: { main: 0xf6f8fb, belly: 0xffffff, dark: 0xc4ccd8 } },
        { id: "black", color: { main: 0x4a4249, belly: 0x6d636b, dark: 0x2e292e } }
      ]
    },
    {
      id: "deer", name: { en: "Fawn", th: "กวางน้อย" },
      scale: 1.05, gait: "walk",
      color: { main: 0xc79463, belly: 0xfff2df, inner: 0xffc2ce, nose: 0x3a2b23, dark: 0x8a6236 },
      body: { w: 14, h: 13, d: 20 }, head: { r: 12.5, y: 30, z: -9 },
      snout: { r: 6, z: -11, y: -3.5, taper: true },
      ears: { type: "leaf", size: 8, spread: 10, tilt: 0.7 },
      eyes: { r: 2.6, spread: 5.8, y: 2, z: -11 },
      legs: { count: 4, len: 14, r: 2.1, spread: 6.5, front: 6, back: -7 },
      tail: { type: "puff", len: 4, r: 3.2 },
      extras: ["antlers", "spots", "neck"],
      trait: { speed: 90, curiosity: -0.7, energy: 0.8, naughty: 0.3 }
    },
    {
      id: "capybara", name: { en: "Capybara", th: "คาปิบารา" },
      scale: 1.15, gait: "walk",
      color: { main: 0xa8784c, belly: 0xc9a077, inner: 0x6b482a, nose: 0x3a2b23, dark: 0x7a5433 },
      body: { w: 17, h: 14, d: 24 }, head: { r: 12, y: 21, z: -13, boxy: true },
      snout: { r: 6.5, z: -10, y: -2.5, flat: true },
      ears: { type: "round", size: 4, spread: 8.5, tilt: 0.35 },
      eyes: { r: 2.4, spread: 5.8, y: 3, z: -10.5 },
      legs: { count: 4, len: 6.5, r: 3.2, spread: 7.5, front: 8, back: -8 },
      tail: { type: "none" },
      extras: ["chill"],
      trait: { speed: 38, curiosity: 0.1, energy: 0.15, naughty: 0.1 }
    },
    {
      id: "hedgehog", name: { en: "Hedgehog", th: "เม่นแคระ" },
      scale: 0.85, gait: "scurry",
      color: { main: 0xd8b98e, belly: 0xfff2df, inner: 0xffb0c4, nose: 0x3a2b23, dark: 0x6b5946 },
      body: { w: 15, h: 12, d: 17 }, head: { r: 10, y: 14, z: -13 },
      snout: { r: 5, z: -8, y: -2.5, taper: true },
      ears: { type: "round", size: 3.2, spread: 6, tilt: 0.3 },
      eyes: { r: 2.2, spread: 4.6, y: 1.5, z: -8 },
      legs: { count: 4, len: 4, r: 2.2, spread: 6.5, front: 5, back: -5.5 },
      tail: { type: "none" },
      extras: ["spikes", "whiskers"],
      trait: { speed: 70, curiosity: -0.5, energy: 0.7, naughty: 0.4 },
      variants: [
        { id: "tan" },
        { id: "salt", color: { main: 0xe4e0d8, dark: 0x8a857c } },
        { id: "cinnamon", color: { main: 0xd39a6a, dark: 0x7a5030 } }
      ]
    },
    {
      id: "squirrel", name: { en: "Squirrel", th: "กระรอก" },
      scale: 0.9, gait: "scurry",
      color: { main: 0xb5825a, belly: 0xfff0dd, inner: 0xffb0c4, nose: 0x3a2b23, dark: 0x7d5636 },
      body: { w: 12, h: 13, d: 15 }, head: { r: 11, y: 21, z: -6 },
      snout: { r: 5, z: -8.5, y: -3, taper: true },
      ears: { type: "leaf", size: 5.5, spread: 6.5, tilt: 0.2 },
      eyes: { r: 2.5, spread: 5.2, y: 2, z: -9.5 },
      legs: { count: 4, len: 5, r: 2.2, spread: 6, front: 5, back: -5.5 },
      tail: { type: "plume", len: 24, r: 6 },
      extras: ["whiskers", "bellyPatch"],
      trait: { speed: 108, curiosity: 0.4, energy: 1.0, naughty: 1.0 },
      variants: [
        { id: "red" },
        { id: "grey", color: { main: 0xa5aab2, belly: 0xf0f2f6, dark: 0x6f757e } },
        { id: "black", color: { main: 0x4a444c, belly: 0x6e6670, dark: 0x2c282e } }
      ]
    },
    {
      id: "raccoon", name: { en: "Raccoon", th: "แรคคูน" },
      scale: 1.0, gait: "walk",
      color: { main: 0x9aa0a8, belly: 0xe2e6ec, inner: 0x3a3640, nose: 0x2b272e, dark: 0x3a3640 },
      body: { w: 15, h: 13, d: 20 }, head: { r: 13, y: 22, z: -9 },
      snout: { r: 6, z: -11, y: -3, taper: true },
      ears: { type: "round", size: 5, spread: 9.5, tilt: 0.3 },
      eyes: { r: 2.6, spread: 6, y: 2, z: -11.5 },
      legs: { count: 4, len: 7, r: 2.8, spread: 7, front: 6, back: -6.5, color: 0x3a3640 },
      tail: { type: "bushy", len: 20, r: 4.6, curl: 0.4 },
      extras: ["eyePatches", "tailRings", "whiskers"],
      trait: { speed: 84, curiosity: 1.0, energy: 0.9, naughty: 1.0 }
    },
    {
      id: "koala", name: { en: "Koala", th: "โคอาล่า" },
      scale: 1.0, gait: "slow",
      color: { main: 0xa8aeb8, belly: 0xeceff4, inner: 0xf0c0cc, nose: 0x3a3640, dark: 0x767c86 },
      body: { w: 16, h: 15, d: 18 }, head: { r: 14, y: 25, z: -6 },
      snout: null,
      ears: { type: "fluff", size: 8, spread: 13, tilt: 0.2 },
      eyes: { r: 2.5, spread: 6.4, y: 2, z: -12 },
      legs: { count: 4, len: 6, r: 3.2, spread: 7.5, front: 6, back: -6.5 },
      tail: { type: "none" },
      extras: ["bigNose", "bellyPatch"],
      trait: { speed: 34, curiosity: 0.2, energy: 0.15, naughty: 0.2 }
    },
    {
      id: "sloth", name: { en: "Sloth", th: "สลอธ" },
      scale: 1.0, gait: "slow",
      color: { main: 0xa39177, belly: 0xd8cbb2, inner: 0xc4a58a, nose: 0x3a3026, dark: 0x6b5c47 },
      body: { w: 14, h: 14, d: 17 }, head: { r: 12.5, y: 23, z: -6 },
      snout: { r: 6, z: -10, y: -3, flat: true },
      ears: { type: "none" },
      eyes: { r: 2.4, spread: 5.6, y: 1, z: -11 },
      legs: { count: 4, len: 8, r: 2.4, spread: 7, front: 6, back: -6.5 },
      tail: { type: "none" },
      extras: ["longArms", "slothMask", "smile"],
      trait: { speed: 24, curiosity: 0.3, energy: 0.05, naughty: 0.15 }
    },
    {
      id: "tiger", name: { en: "Tiger Cub", th: "ลูกเสือ" },
      scale: 1.05, gait: "walk",
      color: { main: 0xeca14a, belly: 0xfff3e0, inner: 0xffb3c6, nose: 0xd9738a, dark: 0x33291f },
      body: { w: 16, h: 13, d: 21 }, head: { r: 14.5, y: 25, z: -8 },
      snout: { r: 7, z: -12, y: -3 },
      ears: { type: "round", size: 5.5, spread: 10, tilt: 0.25 },
      eyes: { r: 2.7, spread: 6.4, y: 2, z: -13 },
      legs: { count: 4, len: 8.5, r: 3, spread: 7.5, front: 6.5, back: -7.5 },
      tail: { type: "long", len: 24, r: 2.2, curl: 0.7 },
      extras: ["whiskers", "bodyStripes"],
      trait: { speed: 86, curiosity: 0.8, energy: 0.85, naughty: 1.0 },
      variants: [
        { id: "orange" },
        { id: "white", color: { main: 0xf6f7fa, belly: 0xffffff, dark: 0x39353f } }
      ]
    },

    {
      id: "penguin", name: { en: "Penguin", th: "เพนกวิน" },
      scale: 0.95, gait: "waddle",
      color: { main: 0x2f3a52, belly: 0xfdfdfd, inner: 0xf6a93b, nose: 0xf6a93b, dark: 0x1f2738 },
      body: { w: 14, h: 19, d: 14 }, head: { r: 12.5, y: 30, z: -3 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.6, spread: 5.4, y: 1.5, z: -10.5 },
      legs: { count: 2, len: 4, r: 2.6, spread: 5, front: 2, back: 2, color: 0xf6a93b },
      tail: { type: "none" },
      extras: ["beak", "flippers", "bellyPatch"],
      trait: { speed: 58, curiosity: 0.5, energy: 0.5, naughty: 0.5 }
    },
    {
      id: "seal", name: { en: "Seal Pup", th: "ลูกแมวน้ำ" },
      scale: 1.0, gait: "wriggle",
      color: { main: 0xdfe4ea, belly: 0xfbfdff, inner: 0xf0b0c0, nose: 0x2e2a33, dark: 0xa8b0bb },
      body: { w: 14, h: 12, d: 24 }, head: { r: 12, y: 15, z: -14 },
      snout: { r: 6.5, z: -9, y: -2.5, flat: true },
      ears: { type: "none" },
      eyes: { r: 3, spread: 5.4, y: 2, z: -9 },
      legs: { count: 0, len: 0, r: 0, spread: 0, front: 0, back: 0 },
      tail: { type: "flipperTail", len: 10, r: 6 },
      extras: ["sideFlippers", "whiskers"],
      trait: { speed: 46, curiosity: 0.7, energy: 0.35, naughty: 0.5 },
      variants: [
        { id: "white" },
        { id: "grey", color: { main: 0xa9b3bf, belly: 0xdfe6ee, dark: 0x757f8c } }
      ]
    },
    {
      id: "otter", name: { en: "Otter", th: "นาก" },
      scale: 0.95, gait: "scurry",
      color: { main: 0x8a6a4c, belly: 0xd8bfa0, inner: 0xf0b0c0, nose: 0x2e2a26, dark: 0x5c452e },
      body: { w: 13, h: 12, d: 23 }, head: { r: 11.5, y: 18, z: -13 },
      snout: { r: 6, z: -9, y: -2.5, flat: true },
      ears: { type: "round", size: 3, spread: 7, tilt: 0.3 },
      eyes: { r: 2.4, spread: 5.2, y: 2, z: -9 },
      legs: { count: 4, len: 4.5, r: 2.4, spread: 6.5, front: 7, back: -7 },
      tail: { type: "cone", len: 16, r: 3.5 },
      extras: ["whiskers", "bellyPatch"],
      trait: { speed: 92, curiosity: 1.0, energy: 0.95, naughty: 0.9 }
    },
    {
      id: "whale", name: { en: "Baby Whale", th: "วาฬน้อย" },
      scale: 1.0, gait: "float",
      color: { main: 0x6f9fd8, belly: 0xdcecfa, inner: 0x4a7cb0, nose: 0x2e3a4a, dark: 0x4a7cb0 },
      body: { w: 16, h: 14, d: 26 }, head: { r: 12, y: 14, z: -14 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.4, spread: 8, y: 1, z: -8 },
      legs: { count: 0, len: 0, r: 0, spread: 0, front: 0, back: 0 },
      tail: { type: "flipperTail", len: 12, r: 8 },
      extras: ["sideFlippers", "dorsalFin", "blowhole", "smile"],
      float: 10,
      trait: { speed: 44, curiosity: 0.6, energy: 0.3, naughty: 0.3 }
    },
    {
      id: "crab", name: { en: "Crab", th: "ปูน้อย" },
      scale: 0.9, gait: "scuttle",
      color: { main: 0xe8604a, belly: 0xffc9b0, inner: 0xffe0d0, nose: 0x8a2f22, dark: 0xb8402e },
      body: { w: 18, h: 9, d: 14 }, head: { r: 0, y: 0, z: 0, none: true },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.6, spread: 6, y: 26, z: -4, stalk: true },
      face: { y: 13, z: -12 },
      legs: { count: 4, len: 6, r: 1.8, spread: 9, front: 5, back: -5 },
      tail: { type: "none" },
      extras: ["claws", "smile"],
      trait: { speed: 74, curiosity: 0.3, energy: 0.7, naughty: 0.8 },
      variants: [
        { id: "red" },
        { id: "blue", color: { main: 0x5a8fd8, belly: 0xb8d4f0, dark: 0x3a5f9a } },
        { id: "purple", color: { main: 0xa87ad0, belly: 0xdcc4f0, dark: 0x6f4a94 } }
      ]
    },
    {
      id: "octopus", name: { en: "Octopus", th: "ปลาหมึกน้อย" },
      scale: 0.95, gait: "float",
      color: { main: 0xdf7fb0, belly: 0xffd4e6, inner: 0xffe8f2, nose: 0x8a3a5f, dark: 0xa85080 },
      body: { w: 13, h: 13, d: 13 }, head: { r: 14, y: 15, z: 0 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 3.2, spread: 6.4, y: 1, z: -11 },
      legs: { count: 0, len: 9, r: 0, spread: 0, front: 0, back: 0 },
      tail: { type: "none" },
      extras: ["tentacles", "smile"],
      float: 4,
      trait: { speed: 56, curiosity: 0.9, energy: 0.5, naughty: 0.8 },
      variants: [
        { id: "pink" },
        { id: "violet", color: { main: 0x9f7ad8, belly: 0xd8c4f4, dark: 0x6f4aa8 } },
        { id: "coral", color: { main: 0xf08a68, belly: 0xffd0bc, dark: 0xb85a3a } }
      ]
    },
    {
      id: "axolotl", name: { en: "Axolotl", th: "อาโซโลเทิล" },
      scale: 0.95, gait: "crawl",
      color: { main: 0xf7b8cf, belly: 0xffe3ee, inner: 0xe8618f, nose: 0xe8618f, dark: 0xe8618f },
      body: { w: 12, h: 9, d: 20 }, head: { r: 11, y: 11, z: -12 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.2, spread: 6, y: 2, z: -9 },
      legs: { count: 4, len: 4, r: 2.2, spread: 7, front: 5, back: -6 },
      tail: { type: "fin", len: 18, r: 6 },
      extras: ["gills", "smile"],
      trait: { speed: 44, curiosity: 0.6, energy: 0.35, naughty: 0.4 },
      variants: [
        { id: "pink" },
        { id: "gold", color: { main: 0xf4d97a, belly: 0xfff2c4, inner: 0xd8a63a, dark: 0xd8a63a } },
        { id: "melanoid", color: { main: 0x5f5a6b, belly: 0x827c90, inner: 0x3f3a4a, dark: 0x3f3a4a } }
      ]
    },
    {
      id: "turtle", name: { en: "Turtle", th: "เต่า" },
      scale: 0.95, gait: "crawl",
      color: { main: 0x8fd18a, belly: 0xdcf3d3, inner: 0xffb0c4, nose: 0x3f6b3a, dark: 0x9c7a3f },
      body: { w: 15, h: 8, d: 17 }, head: { r: 10, y: 12, z: -15 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.3, spread: 4.8, y: 2, z: -8.4 },
      legs: { count: 4, len: 4.5, r: 3, spread: 8.5, front: 6, back: -6.5 },
      tail: { type: "cone", len: 6, r: 2.5 },
      extras: ["shell", "smile"],
      trait: { speed: 30, curiosity: 0.3, energy: 0.2, naughty: 0.3 }
    },
    {
      id: "frog", name: { en: "Frog", th: "กบ" },
      scale: 0.9, gait: "hop",
      color: { main: 0x7cc65a, belly: 0xe9f7cf, inner: 0xffb0c4, nose: 0x4e8a36, dark: 0x4e8a36 },
      body: { w: 16, h: 11, d: 16 }, head: { r: 12, y: 13, z: -5 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 4, spread: 7, y: 9, z: -4, bulge: true },
      legs: { count: 4, len: 5, r: 2.8, spread: 8, front: 6, back: -6 },
      tail: { type: "none" },
      extras: ["smile", "bellyPatch"],
      trait: { speed: 84, curiosity: 0.4, energy: 1.0, naughty: 0.6 },
      variants: [
        { id: "green" },
        { id: "blue", color: { main: 0x5aa8d8, belly: 0xcfe9f7, dark: 0x36698a } },
        { id: "gold", color: { main: 0xe8c65a, belly: 0xfaf0cf, dark: 0xa88a36 } }
      ]
    },

    {
      id: "duck", name: { en: "Duckling", th: "ลูกเป็ด" },
      scale: 0.85, gait: "waddle",
      color: { main: 0xf7d24b, belly: 0xfff0b0, inner: 0xf08a2c, nose: 0xf08a2c, dark: 0xd9a91f },
      body: { w: 14, h: 13, d: 15 }, head: { r: 11.5, y: 20, z: -5 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.4, spread: 5.2, y: 1.5, z: -9.5 },
      legs: { count: 2, len: 4.5, r: 2.2, spread: 5, front: 1, back: 1, color: 0xf08a2c },
      tail: { type: "flat", len: 7, r: 4 },
      extras: ["beak", "flippers"],
      trait: { speed: 70, curiosity: 0.9, energy: 0.8, naughty: 0.6 }
    },
    {
      id: "chicken", name: { en: "Chicken", th: "ไก่" },
      scale: 0.9, gait: "waddle",
      color: { main: 0xfbf6ee, belly: 0xffffff, inner: 0xe8503c, nose: 0xf0a83c, dark: 0xd8cfc0 },
      body: { w: 14, h: 15, d: 16 }, head: { r: 10.5, y: 24, z: -4 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.2, spread: 5, y: 1.5, z: -8.5 },
      legs: { count: 2, len: 6, r: 1.8, spread: 5, front: 1, back: 1, color: 0xf0a83c },
      tail: { type: "feathers", len: 12, r: 5 },
      extras: ["beak", "comb", "wattle", "flippers"],
      trait: { speed: 78, curiosity: 0.6, energy: 0.85, naughty: 0.8 },
      variants: [
        { id: "white" },
        { id: "brown", color: { main: 0xc98a4e, belly: 0xe8c294, dark: 0x8a5a2e } },
        { id: "black", color: { main: 0x4a444f, belly: 0x6b6470, dark: 0x2c282f } }
      ]
    },
    {
      id: "cow", name: { en: "Calf", th: "ลูกวัว" },
      scale: 1.08, gait: "walk",
      color: { main: 0xfaf7f2, belly: 0xffffff, inner: 0xf0b0c0, nose: 0xf0b0c0, dark: 0x3b3740 },
      body: { w: 17, h: 14, d: 22 }, head: { r: 13, y: 24, z: -9 },
      snout: { r: 7, z: -11, y: -3, flat: true, color: 0xf7c4cf },
      ears: { type: "flop", size: 6.5, spread: 11, tilt: 1.2 },
      eyes: { r: 2.6, spread: 6, y: 2.5, z: -11.5 },
      legs: { count: 4, len: 9, r: 2.8, spread: 7.5, front: 6.5, back: -7.5 },
      tail: { type: "tuft", len: 16, r: 1.4 },
      extras: ["hornsPair", "cowSpots"],
      trait: { speed: 52, curiosity: 0.4, energy: 0.35, naughty: 0.4 },
      variants: [
        { id: "holstein" },
        { id: "brown", color: { main: 0xb5825a, belly: 0xe0c4a4, dark: 0x6f4a2e } },
        { id: "pink", color: { main: 0xf7d8e2, belly: 0xfff0f5, dark: 0xc98aa0 } }
      ]
    },
    {
      id: "horse", name: { en: "Pony", th: "ม้าน้อย" },
      scale: 1.08, gait: "walk",
      color: { main: 0xb5814c, belly: 0xdcc0a0, inner: 0xf0b0c0, nose: 0x3a2b23, dark: 0x6b4a2a },
      body: { w: 14, h: 14, d: 22 }, head: { r: 12, y: 31, z: -11 },
      snout: { r: 6, z: -12, y: -4, taper: true },
      ears: { type: "leaf", size: 6.5, spread: 7, tilt: 0.35 },
      eyes: { r: 2.5, spread: 5.8, y: 2, z: -11 },
      legs: { count: 4, len: 14, r: 2.4, spread: 6.5, front: 6.5, back: -7.5 },
      tail: { type: "mane", len: 18, r: 4 },
      extras: ["mane", "neck"],
      trait: { speed: 96, curiosity: 0.6, energy: 0.9, naughty: 0.5 },
      variants: [
        { id: "bay" },
        { id: "white", color: { main: 0xfaf8f4, belly: 0xffffff, dark: 0xd0c8bc } },
        { id: "black", color: { main: 0x453f4a, belly: 0x6a6270, dark: 0x2a262e } },
        { id: "palomino", color: { main: 0xe8c47a, belly: 0xfff0cc, dark: 0xb08a3c } }
      ]
    },
    {
      id: "sheep", name: { en: "Sheep", th: "แกะ" },
      scale: 1.0, gait: "walk",
      color: { main: 0xfdfaf3, belly: 0xffffff, inner: 0xffb0c4, nose: 0x4a4a52, dark: 0x4a4a52 },
      body: { w: 17, h: 15, d: 19 }, head: { r: 11, y: 24, z: -9, color: 0x4a4a52 },
      snout: { r: 5.5, z: -9, y: -2.5, color: 0x5c5c66 },
      ears: { type: "flop", size: 6, spread: 9, tilt: 1.1, color: 0x4a4a52 },
      eyes: { r: 2.2, spread: 5, y: 1.5, z: -9 },
      legs: { count: 4, len: 8, r: 2.4, spread: 7, front: 6, back: -6.5, color: 0x4a4a52 },
      tail: { type: "puff", len: 4, r: 4 },
      extras: ["wool"],
      trait: { speed: 56, curiosity: -0.5, energy: 0.4, naughty: 0.3 },
      variants: [
        { id: "cream" },
        { id: "pink", color: { main: 0xffe4ee } },
        { id: "grey", color: { main: 0xd8dade } }
      ]
    },
    {
      id: "owl", name: { en: "Owl", th: "นกฮูก" },
      scale: 0.9, gait: "hop",
      color: { main: 0xa8875f, belly: 0xf0dcbe, inner: 0xf0a83c, nose: 0xf0a83c, dark: 0x6b543a },
      body: { w: 14, h: 16, d: 14 }, head: { r: 13.5, y: 27, z: -2 },
      snout: null,
      ears: { type: "tuft", size: 6, spread: 8, tilt: 0.2 },
      eyes: { r: 4.2, spread: 6.4, y: 2, z: -11, ring: 0xfff4dc },
      legs: { count: 2, len: 4, r: 2.2, spread: 5, front: 1, back: 1, color: 0xf0a83c },
      tail: { type: "feathers", len: 10, r: 4.5 },
      extras: ["beakSmall", "flippers", "bellyPatch"],
      trait: { speed: 64, curiosity: 0.5, energy: 0.4, naughty: 0.4 },
      variants: [
        { id: "brown" },
        { id: "snowy", color: { main: 0xf6f4ee, belly: 0xffffff, dark: 0xc4bdb0 } },
        { id: "grey", color: { main: 0x9298a2, belly: 0xdde1e8, dark: 0x646a74 } }
      ]
    },
    {
      id: "parrot", name: { en: "Parrot", th: "นกแก้ว" },
      scale: 0.88, gait: "hop",
      color: { main: 0x4fbf6a, belly: 0xf2e85a, inner: 0xe8503c, nose: 0x3a3026, dark: 0x2f8a4a },
      body: { w: 12, h: 15, d: 13 }, head: { r: 10.5, y: 25, z: -3 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.4, spread: 5, y: 2, z: -8.5 },
      legs: { count: 2, len: 4, r: 1.8, spread: 4.5, front: 1, back: 1, color: 0x9a9aa2 },
      tail: { type: "feathers", len: 18, r: 3.5 },
      extras: ["beakSmall", "crest", "flippers"],
      trait: { speed: 88, curiosity: 1.0, energy: 0.95, naughty: 0.95 },
      variants: [
        { id: "green" },
        { id: "macaw", color: { main: 0x3a7fd8, belly: 0xf2c23a, dark: 0x2a5aa0 } },
        { id: "rose", color: { main: 0xf7a8c4, belly: 0xfff0f5, dark: 0xc4708c } }
      ]
    },

    {
      id: "unicorn", name: { en: "Unicorn", th: "ยูนิคอร์น" },
      scale: 1.05, gait: "walk",
      color: { main: 0xfdfbff, belly: 0xffffff, inner: 0xffc2e0, nose: 0xf0a6c8, dark: 0xc9a6ff },
      body: { w: 14, h: 13, d: 21 }, head: { r: 12.5, y: 30, z: -10 },
      snout: { r: 6, z: -11, y: -3.5, taper: true },
      ears: { type: "leaf", size: 7, spread: 8, tilt: 0.5 },
      eyes: { r: 2.6, spread: 5.8, y: 2, z: -11 },
      legs: { count: 4, len: 13, r: 2.4, spread: 6.5, front: 6, back: -7 },
      tail: { type: "mane", len: 18, r: 4 },
      extras: ["horn", "rainbowMane", "sparkle", "neck"],
      trait: { speed: 82, curiosity: 0.7, energy: 0.7, naughty: 0.5 },
      variants: [
        { id: "white" },
        { id: "lavender", color: { main: 0xe6dcff, dark: 0xa88ae8 } },
        { id: "mint", color: { main: 0xdcf7ec, dark: 0x8ad8bc } }
      ]
    },
    {
      id: "dino", name: { en: "Baby Dino", th: "ไดโนน้อย" },
      scale: 1.0, gait: "walk",
      color: { main: 0x7fd4c1, belly: 0xdff7f0, inner: 0xffc2ce, nose: 0x3f8a78, dark: 0xf7c05a },
      body: { w: 15, h: 14, d: 20 }, head: { r: 12.5, y: 25, z: -9 },
      snout: { r: 6.5, z: -11, y: -3, flat: true },
      ears: { type: "none" },
      eyes: { r: 2.8, spread: 6, y: 3, z: -11 },
      legs: { count: 4, len: 8, r: 3.2, spread: 7.5, front: 6, back: -7 },
      tail: { type: "cone", len: 20, r: 5 },
      extras: ["plates", "smile"],
      trait: { speed: 68, curiosity: 0.8, energy: 0.75, naughty: 0.9 },
      variants: [
        { id: "mint" },
        { id: "peach", color: { main: 0xf7b58a, belly: 0xffe4d0, dark: 0xd88a5a } },
        { id: "sky", color: { main: 0x8ac4f0, belly: 0xd8ecfb, dark: 0x5a94c4 } }
      ]
    },
    {
      id: "dragon", name: { en: "Baby Dragon", th: "มังกรน้อย" },
      scale: 1.0, gait: "walk",
      color: { main: 0x9a7fd8, belly: 0xe4d8f7, inner: 0xffc2ce, nose: 0x5a3f94, dark: 0xf7c05a },
      body: { w: 15, h: 13, d: 20 }, head: { r: 13, y: 26, z: -9 },
      snout: { r: 6.5, z: -11.5, y: -3, taper: true },
      ears: { type: "leaf", size: 6, spread: 8, tilt: 0.6 },
      eyes: { r: 2.8, spread: 6, y: 2.5, z: -11.5 },
      legs: { count: 4, len: 8, r: 3, spread: 7.5, front: 6, back: -7 },
      tail: { type: "cone", len: 22, r: 4.5 },
      extras: ["smallWings", "hornsPair", "plates", "smile"],
      wingScale: 1.1,
      trait: { speed: 84, curiosity: 0.9, energy: 0.9, naughty: 1.0 },
      variants: [
        { id: "violet" },
        { id: "ember", color: { main: 0xe8664a, belly: 0xffd0bc, dark: 0xf7c05a } },
        { id: "jade", color: { main: 0x5ac48a, belly: 0xd0f4e0, dark: 0xf7c05a } }
      ]
    },
    {
      id: "phoenix", name: { en: "Phoenix Chick", th: "ลูกฟีนิกซ์" },
      scale: 0.92, gait: "hop",
      color: { main: 0xf28a3c, belly: 0xffd76e, inner: 0xe8503c, nose: 0xe8503c, dark: 0xe8503c },
      body: { w: 13, h: 15, d: 14 }, head: { r: 11, y: 25, z: -3 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.5, spread: 5.2, y: 2, z: -9 },
      legs: { count: 2, len: 4.5, r: 1.8, spread: 4.5, front: 1, back: 1, color: 0xf0a83c },
      tail: { type: "feathers", len: 20, r: 5 },
      extras: ["beakSmall", "crest", "bigWings", "sparkle"],
      wingScale: 1.15,
      float: 4,
      trait: { speed: 94, curiosity: 0.8, energy: 1.0, naughty: 0.7 }
    },
    {
      id: "slime", name: { en: "Slime", th: "สไลม์" },
      scale: 1.0, gait: "bounce",
      color: { main: 0x6fd8c4, belly: 0xc8f7ec, inner: 0xffffff, nose: 0x3a9a86, dark: 0x3a9a86 },
      body: { w: 17, h: 13, d: 17 }, head: { r: 0, y: 0, z: 0, none: true },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 3, spread: 6, y: 14, z: -12 },
      face: { y: 8, z: -14 },
      legs: { count: 0, len: 0, r: 0, spread: 0, front: 0, back: 0 },
      tail: { type: "none" },
      extras: ["jelly", "smileLow"],
      trait: { speed: 62, curiosity: 0.8, energy: 0.9, naughty: 0.7 },
      variants: [
        { id: "aqua" },
        { id: "berry", color: { main: 0xd87ac4, belly: 0xf7c8ec, dark: 0x9a3a86 } },
        { id: "lemon", color: { main: 0xe8d86f, belly: 0xf9f2c8, dark: 0xa89a3a } },
        { id: "grape", color: { main: 0x8f7ad8, belly: 0xd4c8f7, dark: 0x5a3a9a } }
      ]
    },
    {
      id: "bee", name: { en: "Bee", th: "ผึ้ง" },
      scale: 0.78, gait: "flutter",
      color: { main: 0xf2c23a, belly: 0xfff0b8, inner: 0x3a3026, nose: 0x3a3026, dark: 0x3a3026 },
      body: { w: 12, h: 11, d: 15 }, head: { r: 10, y: 14, z: -11 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.6, spread: 4.8, y: 1.5, z: -8 },
      legs: { count: 0, len: 0, r: 0, spread: 0, front: 0, back: 0 },
      tail: { type: "none" },
      extras: ["smallWings", "antennae", "bodyStripes", "smile"],
      wingScale: 1.25,
      float: 26,
      trait: { speed: 104, curiosity: 0.9, energy: 1.0, naughty: 0.8 }
    },
    {
      id: "butterfly", name: { en: "Butterfly", th: "ผีเสื้อ" },
      scale: 0.8, gait: "flutter",
      color: { main: 0x7f9fe8, belly: 0xd8e4fb, inner: 0xf2a8c8, nose: 0x3a3046, dark: 0xf2a8c8 },
      body: { w: 6, h: 7, d: 16 }, head: { r: 7.5, y: 10, z: -10 },
      snout: null,
      ears: { type: "none" },
      eyes: { r: 2.2, spread: 3.6, y: 1, z: -6 },
      legs: { count: 0, len: 0, r: 0, spread: 0, front: 0, back: 0 },
      tail: { type: "none" },
      extras: ["bigWings", "antennae", "sparkle"],
      wingScale: 1.75, wingTilt: -0.62,
      float: 30,
      trait: { speed: 88, curiosity: 0.7, energy: 0.9, naughty: 0.3 },
      variants: [
        { id: "blue" },
        { id: "monarch", color: { main: 0xf08a3c, dark: 0x3a3046 } },
        { id: "rose", color: { main: 0xf28ab4, dark: 0xc4507a } },
        { id: "mint", color: { main: 0x7fd8b8, dark: 0x3a9a7a } }
      ]
    }
  ];

  const SPECIES_BY_ID = new Map(SPECIES.map((s) => [s.id, s]));

  const UI_TEXT = {
    en: {
      open: "Critters", close: "Close", tabs: { pets: "Critters", food: "Treats", toy: "Toys" },
      drag: "Click one, or drag it out to where you want it.", hold: "Tap one, or press and hold to drag it out.",
      hints: { pets: "Tap a critter in the scene and it shows you a trick.", food: "Critters nearby come over to eat.", toy: "Critters come over to bat it around." },
      clear: "Clear all", clearSome: "Clear these", pause: "Pause", resume: "Resume", random: "Surprise me",
      count: "on screen", pieces: "on screen",
      things: { meat: "Roast", apple: "Apple", cookie: "Cookie", carrot: "Carrot", fish: "Fish", cheese: "Cheese", donut: "Donut", cupcake: "Cupcake", honey: "Honey", seeds: "Acorns", ball: "Ball", yarn: "Yarn", bone: "Bone", feather: "Feather", block: "Block", bell: "Bell" },
      lost: "Couldn't load that animal — check the connection and try again",
      full: "That's a full house — clear a few first",
      cleared: "All critters went home", tidied: "Tidied up", nothing: "Nothing to clear"
    },
    th: {
      open: "ปล่อยสัตว์", close: "ปิด", tabs: { pets: "สัตว์", food: "อาหาร", toy: "ของเล่น" },
      drag: "กดเลือก หรือลากออกไปวางตรงที่ชอบ", hold: "แตะเลือก หรือกดค้างแล้วลากออกไปวาง",
      hints: { pets: "แตะตัวสัตว์ในฉาก มันจะโชว์ท่าให้ดู", food: "สัตว์ที่อยู่ใกล้จะเดินมากิน", toy: "สัตว์จะเดินมาตบเล่น" },
      clear: "เก็บให้หมด", clearSome: "เก็บหน้านี้", pause: "หยุด", resume: "เล่นต่อ", random: "สุ่มเลย",
      count: "ตัวบนจอ", pieces: "ชิ้นบนจอ",
      things: { meat: "น่องไก่", apple: "แอปเปิล", cookie: "คุกกี้", carrot: "แครอท", fish: "ปลา", cheese: "ชีส", donut: "โดนัท", cupcake: "คัพเค้ก", honey: "น้ำผึ้ง", seeds: "ลูกโอ๊ก", ball: "ลูกบอล", yarn: "ไหมพรม", bone: "กระดูก", feather: "ไม้ขนนก", block: "บล็อกไม้", bell: "กระพรวน" },
      lost: "โหลดสัตว์ตัวนี้ไม่ได้ เช็คเน็ตแล้วลองเรียกใหม่นะ",
      full: "เต็มแล้วครับ เก็บออกบ้างก่อนนะ",
      cleared: "สัตว์กลับบ้านหมดแล้ว", tidied: "เก็บเรียบร้อยแล้ว", nothing: "ยังไม่มีอะไรให้เก็บ"
    }
  };

  let lang = document.documentElement.lang === "th" ? "th" : "en";
  const T = () => UI_TEXT[lang] || UI_TEXT.en;
  const pickName = (s) => s.name[lang] || s.name.en;

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function angleLerp(from, to, t) {
    let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return from + d * t;
  }

  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) { console.warn("[critters]", msg); return; }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function webglSupported() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext &&
        (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) {
      return false;
    }
  }

  if (typeof window.THREE === "undefined") {
    console.error("[critters] ไม่พบ THREE — สคริปต์ three.js โหลดไม่สำเร็จ");
    buildDock({ disabled: T().noLib });
    return;
  }
  if (!webglSupported()) {
    console.error("[critters] เบราว์เซอร์นี้ไม่รองรับ WebGL");
    buildDock({ disabled: T().noWebGL });
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.id = "critter-canvas";
  document.body.appendChild(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  const HANDY = Math.min(screen.width, screen.height) < 620 || matchMedia("(pointer: coarse)").matches;
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio(HANDY ? Math.min(dpr, 2) : clamp(dpr * 1.5, 1.5, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -4000, 4000);
  camera.position.set(0, 0, 2000);
  camera.near = -14000; camera.updateProjectionMatrix();

  let W = 0, H = 0;
  const stage = () => (document.documentElement.classList.contains("live") && window.KUJU_STAGE) || null;
  function floorTop() {
    const s = stage();
    return s ? Math.min(s.floor(), H - 90) : 60;
  }
  function depthAt(y) {
    const s = stage();
    return s ? s.size(clamp(y, floorTop(), H)) : 1;
  }
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    camera.left = 0; camera.right = W;
    camera.top = 0; camera.bottom = -H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H, false);
  }
  resize();
  window.addEventListener("resize", resize);

  const LIT = {
    uSky: { value: new THREE.Vector3() }, uLow: { value: new THREE.Vector3() }, uKey: { value: new THREE.Vector3() },
    uDir: { value: new THREE.Vector3(-0.42, 0.78, 0.62).normalize() }, uRim: { value: new THREE.Vector3() }, uLayers: { value: 8 }
  };
  function lightUp(theme) {
    const night = theme !== "light" && !!window.KUJU_MODELS;
    LIT.uSky.value.set(...(night ? [0.34, 0.37, 0.60] : [0.62, 0.66, 0.78]));
    LIT.uLow.value.set(...(night ? [0.30, 0.17, 0.17] : [0.46, 0.36, 0.36]));
    LIT.uKey.value.set(...(night ? [1.02, 0.74, 0.50] : [1.12, 0.98, 0.84]));
    LIT.uRim.value.set(...(night ? [0.62, 0.34, 0.52] : [0.42, 0.30, 0.34]));
  }
  lightUp(document.documentElement.dataset.theme);
  window.addEventListener("kuju:theme", (e) => lightUp(e.detail.theme));

  const KIND = { skin: 0, fur: 1, scale: 2, feather: 3, metal: 4, bread: 5, wet: 6, yarn: 7, wood: 8, eye: 9, jelly: 10, shell: 11, ball: 12, ivory: 13, wool: 14, roast: 15, print: 16 };
  const SHELLS = HANDY ? 5 : 8;
  function thinOut(n) {
    const k = Math.min(SHELLS, n <= 6 ? 8 : n <= 12 ? 6 : n <= 22 ? 4 : 3);
    if (LIT.uLayers.value === k) return;
    LIT.uLayers.value = k;
    clayCache.forEach((g) => { if (g.userData.furry) g.instanceCount = k + 1; });
  }

  const SKIN_VS = `
    #include <skinning_pars_vertex>
    varying float vF;
    attribute float aShell; attribute float aFur; attribute vec4 aTone; uniform vec3 uCol; uniform float uLen; uniform float uLayers;
    varying vec3 vN; varying vec3 vO; varying vec3 vP; varying vec3 vV; varying vec3 vC; varying float vH; varying float vA; varying vec2 vUv;
    void main(){
      vO=normal; vP=position; float lay=aShell/uLayers; vH=lay; vUv=uv; vec3 pos=position, nor=normal; vF=aFur;
      #ifdef USE_SKINNING
        #include <skinbase_vertex>
        mat4 sk=bindMatrixInverse*(boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w)*bindMatrix;
        pos=(sk*vec4(position,1.)).xyz; nor=normalize(mat3(sk)*normal);
      #endif
      #ifdef TONED
        vC=aTone.rgb; vA=aTone.a;
      #else
        vC=uCol; vA=1.;
      #endif
      vec3 n=normalize(normalMatrix*nor); vec4 v=modelViewMatrix*vec4(pos+nor*uLen*aFur*lay,1.);
      v.y-=uLen*aFur*lay*lay*.55*(1.-abs(n.y)*.6);
      vN=n; vV=v.xyz; gl_Position=projectionMatrix*v;
    }`;
  const SKIN_FS = `
    varying float vF;
    #ifdef TEXED
    uniform vec3 uOld; uniform vec3 uNew; uniform float uHide;
    #endif
    uniform vec3 uSky; uniform vec3 uLow; uniform vec3 uKey; uniform vec3 uDir; uniform vec3 uRim; uniform float uGloss; uniform float uAlpha; uniform float uLen; uniform vec3 uTint; uniform sampler2D uMap; uniform vec3 uDip;
    varying vec3 vN; varying vec3 vO; varying vec3 vP; varying vec3 vV; varying vec3 vC; varying float vH; varying float vA; varying vec2 vUv;
    float h31(vec3 p){ p=fract(p*vec3(.1031,.1130,.1377)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
    float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
    vec2 cell(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.;
      for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g=vec3(float(x),float(y),float(z)); vec3 o=vec3(h31(i+g),h31(i+g+7.),h31(i+g+13.))*.8+.1; vec3 d=g+o-f; float q=dot(d,d); if(q<a){ b=a; a=q; } else if(q<b) b=q; }
      return sqrt(vec2(a,b)); }
    vec3 bump(vec3 n, float h, float k){ vec3 a=dFdx(vV), b=dFdy(vV); vec3 r=cross(b,n), s=cross(n,a); float d=dot(a,r); return normalize(abs(d)*n-k*sign(d)*(dFdx(h)*r+dFdy(h)*s)); }
    vec3 world(vec3 r){ float y=r.y*.5+.5; vec3 c=mix(uLow,uSky,smoothstep(.25,.75,y)); c+=uKey*(smoothstep(.72,.95,dot(r,uDir))*1.6+smoothstep(.30,.0,abs(r.y-.28))*.22); return c; }
    void main(){
      float dip=1.;
      #ifdef TEXED
        if(uDip.y>.5){ dip=vV.y*uDip.z+vV.z*sqrt(1.-uDip.z*uDip.z)-uDip.x+sin(vV.x*.55+uDip.y)*.45; if(dip<0.&&vH>.001) discard; }
      #endif
      vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
      vec3 base=vC; float gloss=uGloss, wrap=.30, ao=vA, fuzz=.0, shine=1.;
      #ifdef TEXED
        if(vH>.001&&vF<.10) discard;
        base=pow(texture2D(uMap,vUv,-1.2).rgb,vec3(2.2));
        #ifdef DYED
          { float l0=dot(uOld,vec3(.3,.6,.1)), l=dot(base,vec3(.3,.6,.1)); vec3 a=base/max(l,.004)-1., b=uOld/l0-1.; float nb=dot(b,b), mx=max(base.r,max(base.g,base.b)), mn=min(base.r,min(base.g,base.b));
            float k=nb<.02 ? (1.-smoothstep(.22,.50,(mx-mn)/max(mx,.004)))*smoothstep(.10,.34,l/l0) : clamp(dot(a,b)/nb*1.7-.24,0.,1.); float m_=max(vC.r,vC.g), pink=smoothstep(-.10,.04,(base.b-base.g)/max(mx,.004))*smoothstep(.16,.34,(mx-mn)/max(mx,.004)); k*=step(m_,.5)*mix(1.,smoothstep(.16,.42,l/l0)*(1.-pink),smoothstep(.08,.30,m_)); base=mix(base,uNew*clamp(l/l0,.35,1.5),k); }
        #endif
        if(max(vC.r,vC.g)>.5){
          float w=vC.r; vec3 r=reflect(vec3(0.,0.,-1.),n); float e=1.-clamp(n.z,0.,1.);
          vec3 q=base*(mix(uLow,uSky,.6)+uKey*.75)*mix(1.,1.12,w)+(uSky*smoothstep(.1,.9,r.y)+uKey*smoothstep(.80,.97,dot(r,uDir)))*(.05+.35*e*e*e)*mix(.8,1.,w)+uKey*pow(max(dot(n,normalize(uDir+vec3(0.,0.,1.))),0.),30.)*.35*(1.-w);
          q+=vec3(1.)*w*(smoothstep(.945,.970,dot(n,normalize(vec3(-.32,.44,.84))))+.35*smoothstep(.970,.985,dot(n,normalize(vec3(.36,-.30,.88)))));
          gl_FragColor=vec4(pow(clamp(q,0.,1.),vec3(1./2.2)),1.); return;
        }
      #endif
      #if KIND==1 || KIND==14
        vec3 w0=mat3(.80,.36,-.48,-.60,.48,-.64,0.,.80,.60)*vP; w0+=(vec3(vn(w0*.8),vn(w0*.8+9.),vn(w0*.8+17.))-.5)*1.6; float fine=clamp(1.35-length(fwidth(vP))*.85,.12,1.); float grain=mix(.5,vn(w0*2.4),fine); float clump=vn(vP*vec3(.55,.55,.26));
        #if KIND==14
          clump=vn(vP*.62); vec3 q=w0*1.0; 
        #else
          vec3 q=w0*1.35;
        #endif
        vec3 id=floor(q), f=fract(q)-.5; f-=(vec3(h31(id+21.),h31(id+31.),h31(id+41.))-.5)*.5; vec3 o=mat3(.80,.36,-.48,-.60,.48,-.64,0.,.80,.60)*normalize(vO); f-=o*dot(f,o); float len=(.42+.58*h31(id+3.))*(.62+.55*clump);
        if(vH>.001){ float t=vH/max(len,.05); if(t>1.||length(f)>.66*(1.-t)+.10+.18*(1.-fine)) discard; }
        float sh_=clamp(vF*1.4,0.,1.); vec3 n1=n; vec3 own=base;
        base*=mix(mix(.86,.60,fine),mix(1.06,1.16,fine),vH)*(.88+.24*grain)*(.80+.40*clump); base=mix(base,base*base*1.15,(1.-vH)*.30);
        #ifdef TEXED
          base=mix(own,base,sh_); clump=mix(.5,clump,sh_);
          if(uHide>.5&&sh_<.98){
            float bare=1.-sh_, close=clamp(1.25-length(fwidth(vP))*.55,.0,1.)*bare; vec3 hn=n; float soft=vn(vP*.32+3.);
            if(uHide<1.5){ float pore=vn(vP*2.1), dew=vn(vP*.75); base*=mix(1.,.86+.28*soft,bare)*mix(1.,.90+.20*pore,close); hn=bump(n,pore*.30+dew*.55,1.); }
            else if(uHide<2.5){ vec2 w=cell(vP*.58); float e=w.y-w.x, plate=smoothstep(.0,.34,e); base*=mix(1.,.86+.28*soft,bare)*mix(1.,.74+.32*plate,close); hn=bump(n,plate*.80,1.); gloss*=mix(1.,.55+.7*plate,close); }
            else { float knob=vn(vP*.95)*.65+vn(vP*1.9+5.)*.35, pit=vn(vP*2.6); base*=mix(1.,.80+.40*soft,bare)*mix(1.,.84+.20*smoothstep(.25,.80,knob)+.08*pit,close); hn=bump(n,knob*1.1+pit*.18,1.); }
            n=normalize(mix(n,hn,close));
          }
        #endif
        n=normalize(n+(vec3(h31(id+1.),h31(id+5.),h31(id+9.))-.5)*.55*vH*fine+vec3(clump-.5)*.35);
        wrap=.42; fuzz=.55; gloss*=vH;
      #elif KIND==3
        vec2 w=cell(vP*vec3(.62,.30,.50)+vec3(0.,vn(vP*.4)*.5,0.)); float e=w.y-w.x; float barb=vn(vP*vec3(3.4,.7,3.4));
        base*=.80+.26*smoothstep(.0,.55,e)+.24*(barb-.5); n=bump(n,smoothstep(0.,.8,e)*.8+barb*.35,1.); wrap=.36; fuzz=.32;
      #elif KIND==2
        vec2 w=cell(vP*mix(.62,1.05,step(.85,uGloss))); float e=w.y-w.x; base*=mix(.62,.86,step(.85,uGloss))+mix(.50,.18,step(.85,uGloss))*smoothstep(.02,.26,e); base*=.86+.28*vn(vP*.22); n=bump(n,smoothstep(0.,.32,e)*1.1,1.); gloss*=smoothstep(0.,.2,e);
      #elif KIND==5
        float a=vn(vP*.9), b=vn(vP*2.3); base*=.70+.36*a+.26*b; n=bump(n,a*1.3+b*.8,1.); wrap=.36;
      #elif KIND==15
        float a=vn(vP*.55), b=vn(vP*1.7); base=mix(base*.42,base*1.22,smoothstep(.25,.75,a)); n=bump(n,a*1.2+b*.6,1.); gloss*=.5+b;
      #elif KIND==6
        float a=vn(vP*.34), b=vn(vP*1.3); base*=.82+.36*a; n=bump(n,b*.35,1.); shine=.9;
      #elif KIND==11
        float a=vn(vP*.5), b=vn(vP*2.1); base*=.74+.40*a+.14*b; n=bump(n,b*.45+a*.8,1.);
      #elif KIND==7
        float tw=sin(vUv.x*150.+vUv.y*12.566); base*=.70+.34*(tw*.5+.5); n=bump(n,tw*.35,1.); fuzz=.4; wrap=.4;
      #elif KIND==8
        float r=vn(vec3(vP.x*.9+vn(vP*.3)*2.,vP.y*.12,vP.z*.9)); r=fract(r*5.); base*=.72+.36*smoothstep(0.,.5,r)*smoothstep(1.,.7,r)+.10*vn(vP*3.);
      #elif KIND==13
        float a=vn(vP*.6), b=vn(vP*2.6); base*=.80+.22*a+.10*b; n=bump(n,a*.8+b*.2,1.);
      #elif KIND==0
        float a=vn(vP*.8), b=vn(vP*2.4); base*=.86+.20*a+.08*b; n=bump(n,b*.22,1.);
      #elif KIND==12
        float a=atan(vP.z,vP.x)/6.28318*6.; float s=floor(a); float e=abs(fract(a)-.5); vec3 k=mod(s,2.)<.5?vec3(.93,.91,.86):(mod(s+6.,6.)<1.5?vec3(.86,.10,.12):(mod(s+6.,6.)<3.5?vec3(.04,.28,.66):vec3(.92,.58,.05)));
        base=mix(k,vec3(.93,.91,.86),smoothstep(9.1,9.35,abs(vP.y))); float seam=smoothstep(.485,.5,e); base*=1.-seam*.45; n=bump(n,-seam*.5,1.);
      #elif KIND==16
        vec4 t=texture2D(uMap,vUv); if(t.a<.35) discard; base=pow(t.rgb,vec3(2.2))*vC;
      #endif
      vec3 V=vec3(0.,0.,1.); float nv=clamp(n.z,0.,1.);
      #if KIND==9
        {
        vec3 l=normalize(vP); float a=acos(clamp(-l.z,-1.,1.)); float ring=vn(vec3(atan(l.y,l.x)*7.,a*3.,1.));
        vec3 iris=mix(uTint*(.55+.8*ring),uTint*.22,smoothstep(.62,.86,a)); base=mix(vec3(.010),iris,smoothstep(.44,.52,a)); base=mix(base,vec3(.012),smoothstep(.92,1.02,a));
        vec3 r=reflect(-V,n); vec3 c=base*(mix(uLow,uSky,.6)+uKey*.7)+world(r)*(.03+.5*pow(1.-nv,4.));
        c+=vec3(1.)*smoothstep(.955,.975,dot(n,normalize(vec3(-.30,.42,.86))))+vec3(.35)*smoothstep(.972,.985,dot(n,normalize(vec3(.34,-.30,.86))));
        gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); return; }
      #endif
      float d=dot(n,uDir); float kd=clamp((d+wrap)/(1.+wrap),0.,1.); kd*=kd*.4+.6;
      vec3 amb=mix(uLow,uSky,n.y*.5+.5);
      vec3 c=base*(amb*(.35+.65*ao)+uKey*kd*(.45+.55*ao));
      vec3 H=normalize(uDir+V); float sp=pow(max(dot(n,H),0.),mix(10.,130.,gloss*gloss));
      #if KIND==4
        vec3 r=reflect(-V,n); c=base*(world(r)*1.35+.10*amb)+base*uKey*sp*1.4;
      #elif KIND==10
        vec3 r=reflect(-V,n); float deep=pow(nv,1.4); c=base*(amb*.7+uKey*(.35+.65*clamp(.5-d*.5,0.,1.)))*mix(1.35,.80,deep)+world(r)*(.05+.65*pow(1.-nv,3.))+uKey*sp*1.2;
        gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),clamp(uAlpha+pow(1.-nv,2.)*.4+sp*.5,0.,1.)); return;
      #else
        float fr=.04+.96*pow(1.-nv,5.); c+=world(reflect(-V,n))*fr*gloss*shine*ao+uKey*sp*gloss*.75;
        c+=uRim*(base*.8+.10)*pow(1.-nv,2.2)*(fuzz+.25)*(.4+.6*smoothstep(-.4,.8,n.y))*(.35+.65*vH+.0);
      #endif
      gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),uAlpha);
      #ifdef TEXED
        if(dip<0.){ float a=.46*exp(dip*.075); gl_FragColor=vec4(mix(gl_FragColor.rgb,uSky*vec3(.35,.70,.68)+vec3(.02,.09,.09),.55)*a,a); }
        else if(uDip.y>.5) gl_FragColor.rgb=mix(gl_FragColor.rgb*mix(.72,1.,smoothstep(0.,7.,dip)),vec3(.80,.90,.96),smoothstep(1.5,.3,dip)*.65);
      #endif
    }`;

  const toLin = (hex) => [16, 8, 0].map((s) => Math.pow(((hex >> s) & 255) / 255, 2.2));
  const skinCache = new Map();
  function skinMat(kind, o) {
    const k = [kind, o.color || 0, o.gloss || 0, o.opacity == null ? 1 : o.opacity, o.len || 0, o.hide || 0, o.toned ? 1 : 0, o.tint || 0, o.map ? o.map.uuid : "", o.dye ? o.dye.join("/") : ""].join("|");
    let m = skinCache.get(k);
    if (!m) { m = newSkin(kind, o); skinCache.set(k, m); }
    return m;
  }
  function newSkin(kind, o) {
      const see = o.opacity != null && o.opacity < 1;
      return new THREE.ShaderMaterial({
        vertexShader: SKIN_VS, fragmentShader: SKIN_FS, transparent: see, side: o.map && !o.pet ? THREE.DoubleSide : THREE.FrontSide,
        defines: Object.assign({ KIND: KIND[kind] }, o.toned ? { TONED: 1 } : {}, o.pet ? { TEXED: 1 } : {}, o.dye ? { DYED: 1 } : {}), skinning: !!o.pet, extensions: { derivatives: true },
        uniforms: Object.assign({
          uCol: { value: new THREE.Vector3(...toLin(o.color == null ? 0xffffff : o.color)) }, uGloss: { value: o.gloss || 0 }, uAlpha: { value: see ? o.opacity : 1 },
          uLen: { value: o.len || 0 }, uTint: { value: new THREE.Vector3(...toLin(o.tint || 0x3a2010)) }, uMap: { value: o.map || null }, uDip: { value: new THREE.Vector3(0, 0, 1) }, uHide: { value: o.hide || 0 }
        }, o.dye ? { uOld: { value: new THREE.Vector3(...toLin(o.dye[0])) }, uNew: { value: new THREE.Vector3(...toLin(o.dye[1])) } } : {}, LIT)
      });
  }
  const matCache = new Map();
  function mat(color, opts) {
    const o = opts || {};
    const k = color + JSON.stringify(Object.assign({}, o, { map: o.map ? o.map.uuid : 0 }));
    let m = matCache.get(k);
    if (!m) {
      const kind = o.kind || (o.opacity != null && o.opacity < 1 ? "jelly" : "skin");
      m = newSkin(kind, { color: color, opacity: o.opacity, gloss: o.gloss == null ? 0.25 : o.gloss, tint: o.tint, map: o.map });
      m.userData = { color: color, role: o.paint ? "paint" : o.cut ? "cut" : (o.kind || (o.opacity != null && o.opacity < 1) || o.hard) ? "hard" : "clay" };
      matCache.set(k, m);
    }
    return m;
  }
  const flatMat = (color, opacity) =>
    new THREE.MeshBasicMaterial({ color: color, map: SOFT, transparent: true, opacity: opacity != null ? opacity : 1, side: THREE.DoubleSide, depthWrite: false });
  const SOFT = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,.72)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();

  const geoCache = new Map();
  function geo(key, make) {
    let g = geoCache.get(key);
    if (!g) { g = make(); geoCache.set(key, g); }
    return g;
  }
  const form = (g, type, a) => { g.userData = { type: type, a: a || 0 }; return g; };
  const BALL = geo("ball", () => form(new THREE.SphereGeometry(1, 24, 18), "ball"));
  const CONE = geo("cone", () => form(new THREE.ConeGeometry(1, 1, 18, 3).translate(0, 0.5, 0), "cone"));
  const CYL = geo("cyl", () => form(new THREE.CylinderGeometry(1, 1, 1, 18), "cyl"));
  const DISC = geo("disc", () => new THREE.CircleGeometry(1.25, 24));
  const BOX = geo("box", () => form(new THREE.BoxGeometry(1, 1, 1), "box"));
  const hoop = (tube, arc) => geo("ring" + tube + "|" + (arc || 0), () => form(new THREE.TorusGeometry(1, tube, 12, 40, arc || Math.PI * 2), "ring", tube));

  function ellipsoid(rx, ry, rz, color, opts) {
    const m = new THREE.Mesh(BALL, mat(color, opts));
    m.scale.set(rx, ry, rz);
    return m;
  }

  const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function lump(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k;
    const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(hash3(i, j, k), hash3(i + 1, j, k), u), L(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v),
      L(L(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), L(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w);
  }

  function primOf(mesh, inv) {
    mesh.updateMatrixWorld(true);
    const m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    m.decompose(p, q, s);
    const e = new THREE.Matrix4().makeRotationFromQuaternion(q.conjugate()).elements;
    return { p: [p.x, p.y, p.z], r: [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]], s: [Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)], type: mesh.geometry.userData.type, a: mesh.geometry.userData.a,
      c: toLin(mesh.material.userData.color), role: mesh.material.userData.role };
  }
  function gap(o, X, Y, Z) {
    const a = X - o.p[0], b = Y - o.p[1], c = Z - o.p[2], r = o.r, s = o.s;
    const x = r[0] * a + r[1] * b + r[2] * c, y = r[3] * a + r[4] * b + r[5] * c, z = r[6] * a + r[7] * b + r[8] * c;
    if (o.type === "ball") {
      const u = x / s[0], v = y / s[1], w = z / s[2], k0 = Math.sqrt(u * u + v * v + w * w);
      if (k0 < 1e-3) return -Math.min(s[0], s[1], s[2]);
      const u1 = u / s[0], v1 = v / s[1], w1 = w / s[2];
      return k0 * (k0 - 1) / Math.sqrt(u1 * u1 + v1 * v1 + w1 * w1);
    }
    if (o.type === "ring") {
      const R = s[0], q = Math.hypot(x, y) - R;
      return Math.hypot(q, z) - R * o.a;
    }
    if (o.type === "box") {
      const e = 0.30 * Math.min(s[0], s[1], s[2]), dx = Math.abs(x) - s[0] / 2 + e, dy = Math.abs(y) - s[1] / 2 + e, dz = Math.abs(z) - s[2] / 2 + e;
      return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - e;
    }
    if (o.type === "wedge") {
      const L = s[0], h2 = s[2] / 2, u = x + L / 2, slope = h2 / L, n = 1 / Math.hypot(1, slope), e = 0.7;
      const d1 = Math.max(-u, (Math.abs(z) - slope * (L - u)) * n) + e, d2 = Math.abs(y) - s[1] / 2 + e;
      return Math.hypot(Math.max(d1, 0), Math.max(d2, 0)) + Math.min(Math.max(d1, d2), 0) - e;
    }
    let lo, hi, t = 0;
    if (o.type === "cone") { lo = -y; hi = y - s[1]; t = clamp(y / s[1], 0, 1); } else { lo = -y - s[1] / 2; hi = y - s[1] / 2; }
    const m = o.type === "cone" ? 1 - t * 0.9 : 1, rx = s[0] * m, rz = s[2] * m;
    const e = Math.min(0.5, 0.2 * Math.min(s[0], s[2], s[1]));
    const d1 = (Math.hypot(x / rx, z / rz) - 1) * Math.min(rx, rz) + e, d2 = Math.max(lo, hi) + e;
    return Math.hypot(Math.max(d1, 0), Math.max(d2, 0)) + Math.min(Math.max(d1, d2), 0) - e;
  }

  const clayCache = new Map();
  function sculpt(prims, o) {
    const key = JSON.stringify([prims, o]);
    let g = clayCache.get(key);
    if (g) return g;
    const solid = prims.filter((p) => p.role === "clay"), cuts = prims.filter((p) => p.role === "cut"), paint = prims.filter((p) => p.role === "paint");
    const K = o.k, tone = [0, 0, 0];
    const field = (x, y, z, want) => {
      let d = 1e9;
      for (let i = 0; i < solid.length; i++) {
        const e = gap(solid[i], x, y, z);
        if (d > 1e8) { d = e; if (want) { tone[0] = solid[i].c[0]; tone[1] = solid[i].c[1]; tone[2] = solid[i].c[2]; } continue; }
        const h = clamp(0.5 + 0.5 * (e - d) / K, 0, 1);
        if (h < 1) {
          d = e * (1 - h) + d * h - K * h * (1 - h);
          if (want) { const t = clamp((h - 0.5) * 1.6 + 0.5, 0, 1), c = solid[i].c; for (let j = 0; j < 3; j++) tone[j] = c[j] * (1 - t) + tone[j] * t; }
        }
      }
      for (let i = 0; i < cuts.length; i++) {
        const e = -gap(cuts[i], x, y, z), k = o.ck || 0.6, h = clamp(0.5 - 0.5 * (d - e) / k, 0, 1);
        if (want && h > 0) for (let j = 0; j < 3; j++) tone[j] = tone[j] * (1 - h) + cuts[i].c[j] * h;
        d = d * (1 - h) + e * h + k * h * (1 - h);
      }
      if (o.rough) d += (lump(x * o.grain, y * o.grain, z * o.grain) - 0.5) * o.rough;
      if (o.ribs) d += Math.cos(Math.atan2(z, x) * o.ribs) * 0.32;
      if (o.rings) d += Math.sin(y * o.rings + Math.sin(Math.atan2(z, x) * 2) * 1.5) * 0.22;
      return d;
    };
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    solid.forEach((p) => {
      const S = p.type === "ring" ? [p.s[0] * (1 + p.a), p.s[0] * (1 + p.a), p.s[0] * p.a] : p.type === "box" || p.type === "cyl" || p.type === "wedge" ? [p.s[0] * (p.type === "cyl" ? 1 : 0.5), p.s[1] * 0.5, p.s[2] * (p.type === "cyl" ? 1 : 0.5)] : p.s;
      for (let j = 0; j < 3; j++) {
        const e = Math.abs(p.r[j]) * S[0] + Math.abs(p.r[j + 3]) * S[1] + Math.abs(p.r[j + 6]) * S[2];
        lo[j] = Math.min(lo[j], p.p[j] - e); hi[j] = Math.max(hi[j], p.p[j] + e);
      }
    });
    const big = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
    const st = clamp(big / (HANDY ? 18 : o.len ? 23 : 27) * (o.fine || 1), 0.42, 1.7), pad = st * 2 + K * 0.3;
    const n = [0, 1, 2].map((j) => Math.ceil((hi[j] - lo[j] + pad * 2) / st) + 1), nx = n[0], ny = n[1], nz = n[2];
    const F = new Float32Array(nx * ny * nz);
    for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let q = 0; q < nx; q++) F[i++] = field(lo[0] - pad + q * st, lo[1] - pad + j * st, lo[2] - pad + k * st);
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
    const C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let q = 0; q < nx - 1; q++) {
      const b = q + nx * (j + ny * k);
      let m = 0;
      for (let c = 0; c < 8; c++) if (F[b + C[c]] < 0) m |= 1 << c;
      if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, w = 0;
      for (let e = 0; e < 12; e++) {
        const a = E[e][0], c = E[e][1];
        if (((m >> a) & 1) === ((m >> c) & 1)) continue;
        const fa = F[b + C[a]], fc = F[b + C[c]], t = fa / (fa - fc);
        x += (a & 1) + ((c & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((c >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((c >> 2) - (a >> 2)) * t; w++;
      }
      id[b] = P.length / 3;
      P.push(lo[0] - pad + (q + x / w) * st, lo[1] - pad + (j + y / w) * st, lo[2] - pad + (k + z / w) * st);
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    const sy = nx, sz = nx * ny;
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let q = 1; q < nx - 1; q++) {
      const b = q + nx * (j + ny * k), s = F[b] < 0;
      if (s !== F[b + 1] < 0) quad(id[b - sy - sz], id[b - sz], id[b], id[b - sy], s);
      if (s !== F[b + sy] < 0) quad(id[b - 1 - sz], id[b - 1], id[b], id[b - sz], s);
      if (s !== F[b + sz] < 0) quad(id[b - 1 - sy], id[b - sy], id[b], id[b - 1], s);
    }
    const V = P.length / 3, N = new Float32Array(V * 3), T4 = new Float32Array(V * 4), Fu = new Float32Array(V), h = st * 0.5;
    for (let i = 0; i < V; i++) {
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      let a = field(x + h, y, z) - field(x - h, y, z), b = field(x, y + h, z) - field(x, y - h, z), c = field(x, y, z + h) - field(x, y, z - h);
      const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
      const d = field(x, y, z, true);
      x -= a * d; y -= b * d; z -= c * d; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      N.set([a, b, c], i * 3);
      const col = tone.slice();
      paint.forEach((p) => {
        const e = gap(p, x, y, z) + (lump(x * 0.7, y * 0.7, z * 0.7) - 0.5) * (o.ragged == null ? 1.4 : o.ragged), t = clamp(0.5 - e / (o.edge || 1.5), 0, 1);
        for (let j = 0; j < 3; j++) col[j] += (p.c[j] - col[j]) * t;
      });
      const ao = clamp(0.42 + 0.58 * field(x + a * 3.2, y + b * 3.2, z + c * 3.2) / 3.2, 0.25, 1);
      Fu[i] = (o.bald || []).reduce((q, b) => Math.min(q, clamp(Math.hypot(x - b[0], y - b[1], z - b[2]) / b[3] - 0.45, 0.10, 1)), 1);
      T4.set([col[0], col[1], col[2], ao], i * 4);
    }
    g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    g.setAttribute("aTone", new THREE.BufferAttribute(T4, 4));
    g.setAttribute("aFur", new THREE.BufferAttribute(Fu, 1));
    g.setIndex(I);
    const layers = o.len ? SHELLS : 0, sh = new Float32Array(layers + 1);
    for (let i = 0; i <= layers; i++) sh[i] = i;
    g.setAttribute("aShell", new THREE.InstancedBufferAttribute(sh, 1));
    g.userData = { furry: layers > 0 };
    g.instanceCount = layers ? LIT.uLayers.value + 1 : 1;
    clayCache.set(key, g);
    return g;
  }

  function fuse(top, look) {
    top.updateMatrixWorld(true);
    const hosts = [];
    const walk = (host, node, bag) => node.children.slice().forEach((ch) => {
      if (ch.isMesh) {
        const role = ch.material.userData && ch.material.userData.role;
        if (role && role !== "hard" && ch.geometry.userData.type) bag.push(ch);
      } else if (ch.isGroup) { const mine = []; hosts.push([ch, mine]); walk(ch, ch, mine); }
    });
    const first = []; hosts.push([top, first]); walk(top, top, first);
    hosts.forEach((h) => {
      const host = h[0], bag = h[1];
      if (!bag.some((m) => m.material.userData.role === "clay")) return;
      const o = Object.assign({}, look, host.userData.look), inv = host.matrixWorld.clone().invert();
      const prims = bag.map((m) => primOf(m, inv));
      prims.forEach((p) => { p.p = p.p.map((v) => +v.toFixed(2)); p.s = p.s.map((v) => +v.toFixed(2)); p.r = p.r.map((v) => +v.toFixed(3)); });
      bag.forEach((m) => host.remove(m));
      const small = Math.max(...prims.filter((p) => p.role === "clay").map((p) => Math.max(...p.s)));
      const g = sculpt(prims, { k: o.k || clamp(small * 0.28, 0.8, 4.2), len: o.len || 0, rough: o.rough || 0, grain: o.grain || 0.5, ribs: o.ribs || 0, rings: o.rings || 0, fine: o.fine || 1, edge: o.edge || 1.5, ragged: o.ragged, ck: o.ck, bald: o.bald });
      const m = new THREE.Mesh(g, skinMat(o.kind, { gloss: o.gloss, len: o.len, toned: true }));
      m.frustumCulled = false;
      host.add(m);
    });
  }

  const LOOKS = {
    fur: { kind: "fur", len: 1.7, gloss: 0.12 }, bird: { kind: "feather", gloss: 0.12, rough: 0.5, grain: 0.7 }, wet: { kind: "wet", gloss: 0.75 },
    scaly: { kind: "scale", gloss: 0.40 }, crust: { kind: "shell", gloss: 0.62, rough: 0.7, grain: 0.5 }, sleek: { kind: "fur", len: 0.7, gloss: 0.5 }, hide: { kind: "fur", len: 0.9, gloss: 0.22 }
  };
  const LOOK_OF = {
    cat: ["fur", 1.5], shiba: ["fur", 1.9], corgi: ["fur", 1.9], rabbit: ["fur", 1.9], hamster: ["fur", 1.7], pig: ["hide", 0.45], redpanda: ["fur", 2.3], panda: ["fur", 2.1], fox: ["fur", 2.1], bear: ["fur", 2.2],
    deer: ["hide", 0.9], capybara: ["fur", 1.8], hedgehog: ["fur", 1.4], squirrel: ["fur", 1.8], raccoon: ["fur", 2.1], koala: ["fur", 2.2], sloth: ["fur", 2.6], tiger: ["fur", 1.5], penguin: ["sleek", 0.6], seal: ["sleek", 0.4],
    otter: ["fur", 1.3], whale: ["wet"], crab: ["crust"], octopus: ["wet"], axolotl: ["wet"], turtle: ["scaly"], frog: ["wet"], duck: ["bird"], chicken: ["bird"], cow: ["hide", 0.8], horse: ["hide", 0.6], sheep: ["fur", 1.2],
    owl: ["bird"], parrot: ["bird"], unicorn: ["hide", 0.7], dino: ["scaly"], dragon: ["scaly"], phoenix: ["bird"], slime: ["jelly"], bee: ["fur", 1.5], butterfly: ["fur", 1.0]
  };

  const part = (g, look) => { const h = new THREE.Group(); h.userData.look = look; g.add(h); return h; };
  const put = (h, m, x, y, z, rx, ry, rz) => { m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); h.add(m); return m; };
  const solid = (shape, sx, sy, sz, color, o) => { const m = new THREE.Mesh(shape, mat(color, o)); m.scale.set(sx, sy, sz); return m; };
  const bulk = (list, material) => {
    const P = [], N = [], T4 = [], UV = [], I = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
    list.forEach((e) => {
      e.m.updateMatrix(); nm.getNormalMatrix(e.m.matrix);
      const g = e.m.geometry, base = P.length / 3, c = toLin(e.c);
      for (let i = 0; i < g.attributes.position.count; i++) {
        v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(e.m.matrix); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        T4.push(c[0], c[1], c[2], 1); UV.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
      }
      for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("aTone", new THREE.Float32BufferAttribute(T4, 4)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    return new THREE.Mesh(g, material);
  };
  const shapeAt = (shape, s, p, r) => { const m = new THREE.Mesh(shape); m.scale.set(s[0], s[1], s[2]); m.position.set(p[0], p[1], p[2]); m.rotation.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); return m; };

  function sheet(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return t;
  }
  const css = (hex, k) => "rgb(" + [16, 8, 0].map((s) => Math.round(clamp(((hex >> s) & 255) * (k || 1), 0, 255))).join(",") + ")";
  const plates = new Map();
  function plate(key, w, h, draw) { let t = plates.get(key); if (!t) { t = sheet(w, h, draw); plates.set(key, t); } return t; }
  const LEAF = geo("leaf", () => { const g = new THREE.PlaneGeometry(1, 1, 8, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.5; p.setXYZ(i, x, Math.sin(x * 2.4) * 0.10, -p.getY(i)); } g.computeVertexNormals(); return g; });

  const RIGS = {"axolotl":{"head":[0.0,12.99,-6.08],"fl":[7.55,7.72,-8.78],"fr":[-7.31,7.72,-8.73],"bl":[7.13,6.31,7.38],"br":[-9.35,6.31,10.13],"flk":[8.4,2.97,-10.93],"frk":[-8.13,2.97,-10.83],"blk":[7.03,2.43,8.73],"brk":[-9.52,2.43,9.03],"tail":[0.0,11.99,13.9],"tail2":[-10.07,8.52,20.33],"earl":[10.49,23.98,-9.08],"earr":[-10.49,23.98,-9.08],"eyel":[8.21,22.53,-21.88],"eyer":[-8.21,22.53,-21.88],"size":[23.6,36.0,56.7],"bend":0.4,"gloss":0.5,"coat":16100013},"bear":{"head":[0.0,26.04,-17.72],"fl":[8.58,11.68,-11.7],"fr":[-8.73,11.68,-11.3],"bl":[8.28,11.09,11.33],"br":[-8.6,11.09,11.68],"flk":[8.05,4.5,-12.69],"frk":[-8.13,4.5,-12.48],"blk":[8.75,4.27,11.67],"brk":[-8.68,4.27,11.87],"tail":[0.0,27.04,20.33],"tail2":[-1.5,28.38,22.27],"earl":[9.51,39.06,-20.73],"earr":[-9.51,39.06,-20.73],"eyel":[5.76,31.75,-32.68],"eyer":[-5.76,31.75,-32.68],"size":[16.7,46.0,66.8],"bend":0.45,"coat":11102789},"bee":{"head":[0.0,19.02,-9.37],"fl":[0.0,22.0,-6.6],"fr":[0.0,22.0,-6.6],"bl":[0.0,22.0,6.6],"br":[0.0,22.0,6.6],"flk":[0.0,17.6,0.0],"frk":[0.0,17.6,0.0],"blk":[0.0,17.6,0.0],"brk":[0.0,17.6,0.0],"tail":[0.0,13.02,20.67],"tail2":[-1.04,12.42,23.91],"earl":[0.0,19.02,-9.37],"earr":[0.0,19.02,-9.37],"eyel":[6.28,24.65,-23.03],"eyer":[-6.28,24.65,-23.03],"m0":[-5.01,30.04,1.65],"m1":[5.01,30.04,1.65],"size":[17.4,44.0,54.8],"bend":0.55,"limbs":[["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":14989662},"butterfly":{"head":[0.0,23.0,-3.62],"fl":[0.0,23.0,-6.9],"fr":[0.0,23.0,-6.9],"bl":[0.0,23.0,6.9],"br":[0.0,23.0,6.9],"flk":[0.0,18.4,0.0],"frk":[0.0,18.4,0.0],"blk":[0.0,18.4,0.0],"brk":[0.0,18.4,0.0],"tail":[0.0,12.0,6.38],"tail2":[0.08,7.4,10.78],"earl":[0.0,23.0,-3.62],"earr":[0.0,23.0,-3.62],"eyel":[5.39,28.14,-13.09],"eyer":[-5.39,28.14,-13.09],"m0":[-6.5,27.0,4.38],"m1":[6.5,27.0,4.38],"size":[29.7,46.0,34.6],"bend":0.55,"limbs":[["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":10339302},"capybara":{"head":[0.0,27.12,-13.19],"fl":[4.61,7.81,-10.57],"fr":[-5.57,7.81,-10.23],"bl":[8.92,4.21,9.98],"br":[-9.02,4.21,10.81],"flk":[5.75,3.0,-11.94],"frk":[-5.6,3.0,-11.29],"blk":[10.08,1.5,8.82],"brk":[-8.93,1.5,9.07],"tail":[0.0,13.59,25.17],"tail2":[0.0,13.59,28.62],"earl":[9.04,40.17,-13.19],"earr":[-9.04,40.17,-13.19],"eyel":[8.57,36.59,-23.98],"eyer":[-8.57,36.59,-23.98],"size":[16.5,46.0,68.7],"bend":0.55,"coat":13800805},"cat":{"head":[0.0,22.06,-11.78],"fl":[4.56,8.89,-9.07],"fr":[-4.13,8.89,-9.07],"bl":[4.91,8.89,9.27],"br":[-4.49,8.89,8.87],"flk":[5.66,3.42,-12.34],"frk":[-5.27,3.42,-11.99],"blk":[6.18,3.42,10.76],"brk":[-5.78,3.42,10.32],"tail":[0.0,19.05,11.29],"tail2":[-4.1,27.07,15.64],"earl":[8.02,37.11,-11.78],"earr":[-8.02,37.11,-11.78],"eyel":[4.72,30.36,-22.69],"eyer":[-4.72,30.36,-22.69],"size":[14.7,44.0,46.6],"bend":0.6,"coat":15318933},"chicken":{"head":[0.0,30.98,-8.31],"fl":[0.0,25.0,-7.5],"fr":[0.0,25.0,-7.5],"bl":[0.0,25.0,7.5],"br":[0.0,25.0,7.5],"flk":[0.0,20.0,0.0],"frk":[0.0,20.0,0.0],"blk":[0.0,20.0,0.0],"brk":[0.0,20.0,0.0],"tail":[0.0,24.98,14.69],"tail2":[0.09,24.09,20.36],"earl":[0.0,30.98,-8.31],"earr":[0.0,30.98,-8.31],"eyel":[4.79,36.87,-18.94],"eyer":[-4.79,36.87,-18.94],"m0":[-5.71,8.83,-1.98],"m1":[5.48,8.83,-2.72],"m2":[-12.0,28.98,-5.31],"m3":[12.0,28.98,-5.31],"size":[18.4,50.0,50.4],"bend":0.55,"limbs":[["leg",0],["leg",3.14159],["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":16116181},"corgi":{"head":[-0.0,20.19,-13.23],"fl":[4.66,11.92,-11.03],"fr":[-6.44,11.92,-11.03],"bl":[4.2,13.02,11.03],"br":[-5.44,13.02,11.03],"flk":[4.91,5.86,-11.03],"frk":[-6.78,5.86,-11.03],"blk":[4.42,5.86,12.68],"brk":[-5.73,5.86,12.68],"tail":[-0.0,17.99,14.34],"tail2":[-0.0,21.96,17.31],"earl":[9.78,32.1,-14.44],"earr":[-9.42,32.1,-13.16],"eyel":[4.26,28.41,-25.37],"eyer":[-6.53,28.53,-25.06],"size":[16.6,42.0,58.0],"bend":0.55,"coat":13792820},"cow":{"head":[0.0,27.06,-17.06],"fl":[5.74,14.57,-11.82],"fr":[-4.99,14.57,-11.42],"bl":[3.99,14.57,11.56],"br":[-4.25,14.57,11.68],"flk":[7.5,5.6,-13.44],"frk":[-6.35,5.6,-12.61],"blk":[5.96,5.6,14.34],"brk":[-6.34,5.6,13.84],"tail":[0.0,28.06,19.02],"tail2":[-5.19,19.84,18.33],"earl":[10.02,44.1,-18.06],"earr":[-10.02,44.1,-18.06],"eyel":[7.64,38.29,-32.18],"eyer":[-7.64,38.29,-32.18],"size":[25.0,52.0,67.1],"bend":0.8,"coat":15591130},"crab":{"head":[0.0,24.0,-3.94],"fl":[0.0,20.0,-6.0],"fr":[0.0,20.0,-6.0],"bl":[0.0,20.0,6.0],"br":[0.0,20.0,6.0],"flk":[0.0,16.0,0.0],"frk":[0.0,16.0,0.0],"blk":[0.0,16.0,0.0],"brk":[0.0,16.0,0.0],"tail":[0.0,21.4,24.0],"tail2":[0.0,21.4,26.82],"earl":[0.0,24.0,-3.94],"earr":[0.0,24.0,-3.94],"eyel":[9.54,29.99,-12.66],"eyer":[-10.32,29.97,-12.5],"m0":[-13.57,10.5,-1.4],"m1":[-14.54,10.5,2.64],"m2":[-14.42,10.5,8.34],"m3":[-14.45,10.5,8.15],"m4":[-11.0,14.0,-8.94],"m5":[13.52,10.5,-1.52],"m6":[14.53,10.5,2.56],"m7":[14.39,10.5,8.48],"m8":[14.44,10.5,8.19],"m9":[11.0,14.0,-8.94],"size":[35.6,40.0,56.5],"bend":0.55,"limbs":[["leg",0],["leg",3.14159],["leg",0],["leg",3.14159],["tent",0],["leg",3.14159],["leg",0],["leg",3.14159],["leg",0],["tent",0]],"nolegs":1,"nohead":1,"noears":1,"gloss":0.5,"coat":15618097},"deer":{"head":[0.0,29.87,-12.92],"fl":[4.67,16.7,-8.51],"fr":[-4.41,16.7,-8.35],"bl":[4.49,17.47,8.24],"br":[-4.71,17.47,8.62],"flk":[6.28,6.42,-11.13],"frk":[-5.34,6.42,-10.34],"blk":[5.41,6.72,10.59],"brk":[-5.95,6.72,12.81],"tail":[0.0,26.88,14.95],"tail2":[0.73,27.83,18.83],"earl":[7.96,48.78,-10.93],"earr":[-7.96,48.78,-10.93],"eyel":[7.67,40.36,-24.57],"eyer":[-7.67,40.36,-24.57],"size":[22.8,60.0,56.2],"bend":0.9,"coat":12155983},"dino":{"head":[0.0,31.01,-3.17],"fl":[8.0,23.0,-5.17],"fr":[-8.0,23.0,-5.17],"bl":[8.3,6.63,3.97],"br":[-8.04,6.63,6.36],"flk":[8.26,20.92,-7.77],"frk":[-8.26,20.92,-7.77],"blk":[10.87,2.55,2.82],"brk":[-11.41,2.55,4.45],"tail":[0.0,10.0,12.84],"tail2":[-5.92,17.31,22.58],"earl":[0.0,31.01,-3.17],"earr":[0.0,31.01,-3.17],"eyel":[8.77,43.72,-15.57],"eyer":[-8.77,43.72,-15.57],"size":[17.3,60.0,59.9],"bend":0.5,"noears":1,"gloss":0.35,"coat":5751972},"dragon":{"head":[0.0,30.95,-1.13],"fl":[7.99,24.96,-3.13],"fr":[-7.99,24.96,-3.13],"bl":[6.35,4.99,4.06],"br":[-7.22,4.99,2.2],"flk":[8.51,22.36,-6.25],"frk":[-8.51,22.36,-6.25],"blk":[9.45,1.9,1.51],"brk":[-9.44,1.9,-0.22],"tail":[0.0,7.99,11.84],"tail2":[-12.01,13.3,15.21],"earl":[10.98,40.93,-1.13],"earr":[-10.98,40.93,-1.13],"eyel":[6.91,39.98,-11.45],"eyer":[-6.91,39.98,-11.45],"m0":[-8.98,28.95,9.85],"m1":[8.98,28.95,9.85],"size":[32.4,58.0,44.4],"bend":0.5,"limbs":[["wing",0],["wing",0]],"gloss":0.35,"coat":12554194},"duck":{"head":[0.0,22.93,-2.16],"fl":[0.0,23.0,-6.9],"fr":[0.0,23.0,-6.9],"bl":[0.0,23.0,6.9],"br":[0.0,23.0,6.9],"flk":[0.0,18.4,0.0],"frk":[0.0,18.4,0.0],"blk":[0.0,18.4,0.0],"brk":[0.0,18.4,0.0],"tail":[0.0,16.95,9.8],"tail2":[-1.44,17.47,13.16],"earl":[0.0,22.93,-2.16],"earr":[0.0,22.93,-2.16],"eyel":[5.55,34.4,-9.48],"eyer":[-5.55,34.4,-9.48],"m0":[-3.94,6.22,-0.19],"m1":[3.39,6.22,-0.15],"m2":[-9.97,19.94,-0.17],"m3":[9.97,19.94,-0.17],"size":[13.8,46.0,32.6],"bend":0.55,"limbs":[["leg",0],["leg",3.14159],["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":15318358},"fox":{"head":[0.0,24.0,-9.36],"fl":[4.61,12.86,-9.44],"fr":[-3.48,12.86,-9.52],"bl":[4.38,12.86,9.97],"br":[-4.15,12.86,8.99],"flk":[5.43,4.94,-10.26],"frk":[-4.52,4.94,-9.38],"blk":[5.67,4.94,12.99],"brk":[-5.35,4.94,12.46],"tail":[0.0,21.0,12.64],"tail2":[-3.79,21.49,22.47],"earl":[8.0,37.0,-9.36],"earr":[-8.0,37.0,-9.36],"eyel":[5.01,29.5,-23.58],"eyer":[-5.01,29.5,-23.58],"size":[15.0,46.0,62.3],"bend":1,"coat":14189392},"frog":{"head":[0.0,19.99,-2.41],"fl":[8.56,8.45,-5.13],"fr":[-9.39,8.45,-5.17],"bl":[19.03,6.5,4.73],"br":[-17.93,6.5,5.57],"flk":[7.86,3.25,-7.76],"frk":[-7.05,3.25,-7.71],"blk":[18.41,2.5,1.36],"brk":[-17.9,2.5,2.12],"tail":[0.0,8.7,22.44],"tail2":[0.0,8.7,24.65],"earl":[0.0,19.99,-2.41],"earr":[0.0,19.99,-2.41],"eyel":[9.32,34.38,-12.35],"eyer":[-9.32,34.38,-12.35],"size":[25.0,40.0,44.6],"bend":0.4,"noears":1,"gloss":0.55,"coat":9426752},"hamster":{"head":[0.0,17.88,1.74],"fl":[4.97,13.42,-2.23],"fr":[-4.97,13.42,-2.23],"bl":[7.37,3.19,2.4],"br":[-7.53,3.19,2.07],"flk":[4.19,11.87,-4.82],"frk":[-4.19,11.87,-4.82],"blk":[7.54,1.0,1.76],"brk":[-7.62,1.0,1.49],"tail":[0.0,2.63,20.63],"tail2":[0.0,2.63,22.5],"earl":[7.95,29.31,0.75],"earr":[-7.95,29.31,0.75],"eyel":[4.51,26.06,-8.15],"eyer":[-4.51,26.06,-8.15],"size":[11.9,34.0,37.4],"bend":0.5,"coat":14196329},"hedgehog":{"head":[0.0,11.98,-10.9],"fl":[3.38,5.37,-7.38],"fr":[-3.52,5.37,-6.67],"bl":[4.73,3.17,7.12],"br":[-4.34,3.17,6.94],"flk":[4.17,2.07,-7.43],"frk":[-4.82,2.07,-6.7],"blk":[4.84,0.99,6.86],"brk":[-4.31,0.99,6.49],"tail":[0.0,14.4,19.58],"tail2":[0.0,14.4,21.99],"earl":[6.49,21.96,-11.9],"earr":[-6.49,21.96,-11.9],"eyel":[5.13,18.47,-19.5],"eyer":[-5.13,18.47,-19.5],"size":[18.1,36.0,48.6],"bend":0.55,"coat":12424559},"horse":{"head":[0.0,30.01,-11.65],"fl":[4.52,18.33,-9.71],"fr":[-4.3,18.33,-8.47],"bl":[5.15,19.11,7.6],"br":[-5.31,19.11,10.58],"flk":[5.92,7.05,-11.96],"frk":[-5.17,7.05,-8.5],"blk":[4.78,7.35,10.85],"brk":[-5.88,7.35,14.12],"tail":[0.0,28.01,19.38],"tail2":[-1.67,19.08,24.27],"earl":[5.0,52.03,-14.65],"earr":[-5.0,52.03,-14.65],"eyel":[6.98,41.39,-28.75],"eyer":[-6.98,41.39,-28.75],"size":[13.0,60.0,71.7],"bend":0.8,"coat":13861454},"koala":{"head":[0.0,19.87,-10.99],"fl":[6.46,7.11,-6.76],"fr":[-6.58,7.11,-5.47],"bl":[8.37,5.17,6.41],"br":[-8.7,5.17,5.81],"flk":[6.72,2.73,-11.39],"frk":[-7.03,2.73,-9.47],"blk":[7.19,1.99,6.63],"brk":[-8.69,1.99,5.5],"tail":[0.0,5.79,19.61],"tail2":[0.0,5.79,22.39],"earl":[10.93,38.75,-8.01],"earr":[-10.93,38.75,-8.01],"eyel":[6.54,29.35,-20.71],"eyer":[-6.54,29.35,-20.71],"size":[24.0,46.0,51.7],"bend":0.55,"coat":11579567},"octopus":{"head":[0.0,13.0,0.15],"fl":[0.0,21.0,-6.3],"fr":[0.0,21.0,-6.3],"bl":[0.0,21.0,6.3],"br":[0.0,21.0,6.3],"flk":[0.0,16.8,0.0],"frk":[0.0,16.8,0.0],"blk":[0.0,16.8,0.0],"brk":[0.0,16.8,0.0],"tail":[0.0,8.1,22.35],"tail2":[0.0,8.1,24.96],"earl":[0.0,13.0,0.15],"earr":[0.0,13.0,0.15],"eyel":[7.1,23.12,-8.89],"eyer":[-7.1,23.12,-8.89],"m0":[-5.51,6.0,-8.51],"m1":[-10.38,7.13,-3.87],"m2":[-11.61,6.69,5.17],"m3":[-9.52,6.7,9.46],"m4":[-1.78,3.78,14.02],"m5":[5.72,5.67,12.7],"m6":[12.0,6.87,1.91],"m7":[10.46,6.44,-3.73],"size":[27.3,42.0,52.5],"bend":0.55,"limbs":[["tent",0],["tent",0],["tent",0],["tent",0],["tent",0],["tent",0],["tent",0],["tent",0]],"nolegs":1,"noears":1,"gloss":0.55,"coat":16160400},"otter":{"head":[0.0,23.0,-9.07],"fl":[3.12,5.2,-10.25],"fr":[-6.01,5.2,-6.95],"bl":[6.58,3.3,8.72],"br":[-6.49,3.3,8.49],"flk":[3.17,2.0,-13.94],"frk":[-7.81,2.0,-9.96],"blk":[6.9,1.05,8.54],"brk":[-6.96,1.05,8.1],"tail":[0.0,4.0,20.92],"tail2":[-1.36,2.05,27.5],"earl":[10.5,30.49,-13.07],"earr":[-10.5,30.49,-13.07],"eyel":[5.43,30.33,-21.71],"eyer":[-5.43,30.33,-21.71],"size":[12.8,38.0,63.3],"bend":0.55,"coat":9398350},"owl":{"head":[0.0,30.98,-7.98],"fl":[0.0,25.0,-7.5],"fr":[0.0,25.0,-7.5],"bl":[0.0,25.0,7.5],"br":[0.0,25.0,7.5],"flk":[0.0,20.0,0.0],"frk":[0.0,20.0,0.0],"blk":[0.0,20.0,0.0],"brk":[0.0,20.0,0.0],"tail":[0.0,8.0,14.0],"tail2":[-0.81,3.78,19.2],"earl":[10.49,44.97,-9.98],"earr":[-10.49,44.97,-9.98],"eyel":[6.49,38.19,-18.76],"eyer":[-6.49,38.19,-18.76],"m0":[-4.94,6.24,-4.46],"m1":[4.88,6.24,-4.39],"m2":[-13.99,29.98,-2.99],"m3":[13.99,29.98,-2.99],"size":[18.5,50.0,49.8],"bend":0.55,"limbs":[["leg",0],["leg",3.14159],["wing",0],["wing",0]],"nolegs":1,"coat":10582360},"panda":{"head":[0.0,23.98,-19.93],"fl":[5.98,11.69,-15.14],"fr":[-4.47,11.69,-15.95],"bl":[6.35,9.87,15.98],"br":[-5.68,9.87,15.11],"flk":[6.96,4.49,-20.02],"frk":[-5.78,4.49,-19.34],"blk":[7.84,3.79,14.33],"brk":[-8.0,3.79,14.71],"tail":[0.0,24.98,26.06],"tail2":[-1.68,25.28,27.27],"earl":[10.5,39.98,-23.93],"earr":[-10.5,39.98,-23.93],"eyel":[6.41,31.55,-36.07],"eyer":[-6.41,31.55,-36.07],"size":[16.7,46.0,73.5],"bend":0.42,"coat":15724523},"parrot":{"head":[0.0,29.01,-7.2],"fl":[0.0,25.0,-7.5],"fr":[0.0,25.0,-7.5],"bl":[0.0,25.0,7.5],"br":[0.0,25.0,7.5],"flk":[0.0,20.0,0.0],"frk":[0.0,20.0,0.0],"blk":[0.0,20.0,0.0],"brk":[0.0,20.0,0.0],"tail":[0.0,10.0,12.81],"tail2":[-0.72,5.18,18.92],"earl":[0.0,29.01,-7.2],"earr":[0.0,29.01,-7.2],"eyel":[6.97,36.7,-17.28],"eyer":[-6.97,36.7,-17.28],"m0":[-7.71,8.84,-4.42],"m1":[6.48,8.84,-4.9],"m2":[-12.01,28.01,-2.19],"m3":[12.01,28.01,-2.19],"size":[15.8,50.0,52.0],"bend":0.55,"limbs":[["leg",0],["leg",3.14159],["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":7458394},"penguin":{"head":[-0.0,32.25,0.0],"fl":[-0.0,26.01,-7.8],"fr":[-0.0,26.01,-7.8],"bl":[-0.0,26.01,7.8],"br":[-0.0,26.01,7.8],"flk":[-0.0,20.81,0.0],"frk":[-0.0,20.81,0.0],"blk":[-0.0,20.81,0.0],"brk":[-0.0,20.81,0.0],"tail":[-0.0,5.2,14.05],"tail2":[-0.0,5.2,15.45],"earl":[-0.0,32.25,0.0],"earr":[-0.0,32.25,0.0],"eyel":[6.76,39.28,-14.24],"eyer":[-6.76,39.28,-14.22],"m0":[-7.28,4.16,-5.2],"m1":[7.28,4.16,-5.2],"m2":[-14.05,29.65,-3.64],"m3":[14.05,29.65,-3.64],"size":[23.6,52.0,45.1],"bend":0.55,"limbs":[["leg",0],["leg",3.14159],["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":6514797},"phoenix":{"head":[0.0,29.09,-9.12],"fl":[0.0,27.0,-8.1],"fr":[0.0,27.0,-8.1],"bl":[0.0,27.0,8.1],"br":[0.0,27.0,8.1],"flk":[0.0,21.6,0.0],"frk":[0.0,21.6,0.0],"blk":[0.0,21.6,0.0],"brk":[0.0,21.6,0.0],"tail":[0.0,20.06,11.95],"tail2":[0.02,19.09,18.23],"earl":[0.0,29.09,-9.12],"earr":[0.0,29.09,-9.12],"eyel":[5.64,34.69,-17.74],"eyer":[-5.64,34.69,-17.74],"m0":[-4.59,8.08,-0.75],"m1":[4.94,8.08,-3.16],"m2":[-11.04,26.08,-3.1],"m3":[11.04,26.08,-3.1],"size":[16.3,54.0,48.6],"bend":0.55,"limbs":[["leg",0],["leg",3.14159],["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":15165753},"pig":{"head":[0.0,21.68,-15.14],"fl":[4.93,11.29,-11.64],"fr":[-4.64,11.29,-11.1],"bl":[5.28,11.56,11.54],"br":[-4.98,11.56,11.2],"flk":[5.99,4.34,-12.99],"frk":[-5.77,4.34,-12.33],"blk":[5.14,4.44,13.65],"brk":[-5.51,4.44,13.5],"tail":[0.0,24.64,22.31],"tail2":[-0.93,26.4,24.63],"earl":[8.87,33.51,-16.13],"earr":[-8.87,33.51,-16.13],"eyel":[7.08,27.93,-28.41],"eyer":[-7.08,27.93,-28.41],"size":[19.2,41.0,62.8],"bend":0.6,"coat":15447730},"rabbit":{"head":[0.0,20.0,-4.34],"fl":[3.85,5.33,-5.93],"fr":[-3.77,5.33,-6.09],"bl":[7.6,4.2,6.01],"br":[-8.02,4.2,6.02],"flk":[4.2,2.05,-8.98],"frk":[-4.23,2.05,-9.15],"blk":[7.06,1.5,7.06],"brk":[-7.42,1.5,6.93],"tail":[0.0,17.0,24.65],"tail2":[-0.18,16.47,27.38],"earl":[4.0,34.99,-3.34],"earr":[-4.0,34.99,-3.34],"eyel":[7.25,27.24,-17.57],"eyer":[-7.25,27.24,-17.57],"size":[13.8,48.0,58.1],"bend":0.5,"coat":15527661},"raccoon":{"head":[0.0,22.0,-12.04],"fl":[5.06,9.35,-10.72],"fr":[-5.73,9.35,-8.97],"bl":[5.15,8.48,9.47],"br":[-4.93,8.48,10.22],"flk":[5.81,3.59,-12.55],"frk":[-6.72,3.59,-10.82],"blk":[6.88,3.26,8.51],"brk":[-6.52,3.26,9.03],"tail":[0.0,15.99,16.97],"tail2":[0.2,18.65,30.44],"earl":[10.0,38.0,-14.04],"earr":[-10.0,38.0,-14.04],"eyel":[5.28,29.5,-28.95],"eyer":[-5.28,29.5,-28.95],"size":[18.6,45.0,76.3],"bend":0.55,"coat":10195848},"redpanda":{"head":[0.0,21.95,-15.63],"fl":[6.59,10.88,-10.99],"fr":[-5.71,10.88,-11.46],"bl":[5.72,10.32,11.7],"br":[-5.91,10.32,10.74],"flk":[6.34,4.19,-11.94],"frk":[-5.38,4.19,-11.13],"blk":[7.16,3.97,12.1],"brk":[-6.83,3.97,10.63],"tail":[0.0,13.97,15.29],"tail2":[-7.88,9.16,21.99],"earl":[9.97,35.91,-19.62],"earr":[-9.97,35.91,-19.62],"eyel":[4.37,28.6,-29.94],"eyer":[-4.37,28.6,-29.94],"size":[20.0,43.0,68.3],"bend":0.5,"coat":10834233},"seal":{"head":[0.0,20.02,-16.41],"fl":[0.0,20.0,-6.0],"fr":[0.0,20.0,-6.0],"bl":[0.0,20.0,6.0],"br":[0.0,20.0,6.0],"flk":[0.0,16.0,0.0],"frk":[0.0,16.0,0.0],"blk":[0.0,16.0,0.0],"brk":[0.0,16.0,0.0],"tail":[0.0,4.0,23.62],"tail2":[-0.53,2.04,31.26],"earl":[0.0,20.02,-16.41],"earr":[0.0,20.02,-16.41],"eyel":[6.65,30.41,-29.87],"eyer":[-6.65,30.41,-29.87],"m0":[-12.01,8.01,-14.41],"m1":[12.01,8.01,-14.41],"size":[24.4,40.0,77.2],"bend":0.55,"limbs":[["wing",0],["wing",0]],"nolegs":1,"noears":1,"coat":14803937},"sheep":{"head":[0.0,25.99,-11.62],"fl":[5.2,12.18,-9.69],"fr":[-5.37,12.18,-10.19],"bl":[5.08,12.18,9.94],"br":[-4.96,12.18,9.94],"flk":[6.15,4.7,-10.78],"frk":[-6.32,4.7,-10.9],"blk":[5.34,4.7,12.75],"brk":[-5.29,4.7,12.73],"tail":[0.0,23.99,19.33],"tail2":[-1.41,25.39,21.22],"earl":[9.98,36.97,-12.62],"earr":[-9.98,36.97,-12.62],"eyel":[6.4,33.93,-23.92],"eyer":[-6.4,33.93,-23.92],"size":[21.6,48.0,54.4],"bend":0.55,"coat":15194821},"shiba":{"head":[-0.0,25.25,-12.28],"fl":[6.56,17.58,-12.28],"fr":[-5.86,17.58,-12.28],"bl":[6.63,18.6,12.28],"br":[-6.62,18.6,12.28],"flk":[6.9,8.37,-12.28],"frk":[-6.16,8.37,-12.28],"blk":[6.98,8.88,14.33],"brk":[-6.97,8.88,14.33],"tail":[-0.0,24.23,16.89],"tail2":[-0.0,28.84,16.89],"earl":[11.04,39.62,-17.63],"earr":[-8.32,39.62,-15.99],"eyel":[5.38,32.71,-26.23],"eyer":[-4.85,32.83,-24.59],"size":[14.7,47.0,52.9],"bend":0.55,"coat":13931348},"slime":{"head":[0.0,10.0,-0.37],"fl":[0.0,20.0,-6.0],"fr":[0.0,20.0,-6.0],"bl":[0.0,20.0,6.0],"br":[0.0,20.0,6.0],"flk":[0.0,16.0,0.0],"frk":[0.0,16.0,0.0],"blk":[0.0,16.0,0.0],"brk":[0.0,16.0,0.0],"tail":[0.0,2.11,23.91],"tail2":[0.0,2.11,26.77],"earl":[0.0,10.0,-0.37],"earr":[0.0,10.0,-0.37],"eyel":[9.25,25.82,-21.16],"eyer":[-9.25,25.82,-21.16],"size":[29.4,40.0,56.4],"bend":0.55,"nolegs":1,"gloss":0.75,"coat":5161413},"sloth":{"head":[0.0,23.0,3.5],"fl":[9.0,20.0,-1.5],"fr":[-9.0,20.0,-1.5],"bl":[13.0,8.0,1.5],"br":[-13.0,8.0,1.5],"flk":[6.92,11.16,-4.1],"frk":[-6.92,11.16,-4.1],"blk":[13.0,5.92,-2.66],"brk":[-13.0,5.92,-2.66],"tail":[0.0,9.49,20.56],"tail2":[0.0,9.49,22.21],"earl":[0.0,23.0,3.5],"earr":[0.0,23.0,3.5],"eyel":[6.28,31.5,-4.47],"eyer":[-6.28,31.5,-4.47],"size":[17.0,46.0,33.1],"bend":0.55,"noears":1,"coat":10713940},"squirrel":{"head":[0.0,22.01,-7.1],"fl":[6.24,8.86,-8.46],"fr":[-7.29,8.86,-7.34],"bl":[9.88,4.02,7.52],"br":[-10.15,4.02,8.28],"flk":[6.94,3.42,-14.19],"frk":[-8.26,3.42,-12.06],"blk":[10.57,1.42,5.89],"brk":[-10.59,1.42,6.96],"tail":[0.0,12.02,20.89],"tail2":[-0.03,30.99,29.29],"earl":[7.0,40.0,-13.09],"earr":[-7.0,40.0,-13.09],"eyel":[7.97,31.71,-22.96],"eyer":[-7.97,31.71,-22.96],"size":[15.9,50.0,83.0],"bend":0.55,"coat":12882026},"tiger":{"head":[0.0,21.69,-15.34],"fl":[5.99,11.25,-10.28],"fr":[-6.21,11.25,-10.49],"bl":[5.46,11.25,10.4],"br":[-5.63,11.25,10.36],"flk":[6.11,4.32,-13.45],"frk":[-6.6,4.32,-13.57],"blk":[6.03,4.32,12.7],"brk":[-6.3,4.32,13.04],"tail":[0.0,13.8,19.18],"tail2":[-0.82,8.46,28.91],"earl":[9.86,37.47,-19.29],"earr":[-9.86,37.47,-19.29],"eyel":[5.23,32.37,-28.29],"eyer":[-5.23,32.37,-28.29],"size":[16.4,45.0,73.5],"bend":0.6,"coat":14722145},"turtle":{"head":[0.0,20.01,-17.59],"fl":[12.81,12.29,-12.65],"fr":[-12.57,12.29,-12.56],"bl":[11.38,9.56,11.82],"br":[-11.4,9.56,13.38],"flk":[15.76,4.73,-14.47],"frk":[-15.18,4.73,-15.02],"blk":[13.11,3.68,13.05],"brk":[-13.9,3.68,14.72],"tail":[0.0,10.01,26.42],"tail2":[-6.37,12.43,25.75],"earl":[0.0,20.01,-17.59],"earr":[0.0,20.01,-17.59],"eyel":[7.54,31.8,-33.63],"eyer":[-7.54,31.8,-33.63],"size":[20.7,42.0,71.3],"bend":0.4,"noears":1,"gloss":0.4,"coat":10933104},"unicorn":{"head":[0.0,32.01,-10.28],"fl":[4.6,14.92,-9.89],"fr":[-5.06,14.92,-7.79],"bl":[6.39,18.14,7.79],"br":[-4.04,18.14,9.9],"flk":[5.22,5.74,-12.46],"frk":[-5.61,5.74,-8.73],"blk":[8.0,6.98,10.57],"brk":[-4.06,6.98,14.19],"tail":[0.0,28.01,20.73],"tail2":[-1.2,21.39,26.42],"earl":[5.5,53.02,-14.29],"earr":[-5.5,53.02,-14.29],"eyel":[7.58,41.62,-26.38],"eyer":[-7.58,41.62,-26.38],"size":[14.9,62.0,69.8],"bend":0.8,"coat":14539496},"whale":{"head":[0.0,17.97,-8.41],"fl":[0.0,19.0,-5.7],"fr":[0.0,19.0,-5.7],"bl":[0.0,19.0,5.7],"br":[0.0,19.0,5.7],"flk":[0.0,15.2,0.0],"frk":[0.0,15.2,0.0],"blk":[0.0,15.2,0.0],"brk":[0.0,15.2,0.0],"tail":[0.0,16.97,17.54],"tail2":[-7.63,21.14,26.67],"earl":[0.0,17.97,-8.41],"earr":[0.0,17.97,-8.41],"eyel":[11.89,21.93,-23.54],"eyer":[-11.89,21.93,-23.54],"m0":[-12.98,8.99,-3.42],"m1":[12.98,8.99,-3.42],"size":[28.5,38.0,61.7],"bend":0.55,"limbs":[["wing",0],["wing",0]],"nolegs":1,"noears":1,"gloss":0.55,"coat":5938642}};
  const PET_BASE = (document.currentScript && document.currentScript.src || "js/critters.js").replace(/critters\.js.*$/, "pets/");
  const PET_VER = (/[?&]v=([\w.-]+)/.exec(document.currentScript && document.currentScript.src || "") || [])[1];
  const pets = new Map();
  function fetchPet(id) {
    let p = pets.get(id);
    if (p) return p;
    p = new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = PET_BASE + id + ".js" + (PET_VER ? "?v=" + PET_VER : "");
      s.onload = () => { const d = window.KUJU_PETS && window.KUJU_PETS[id]; if (d) unpackPet(d).then(ok, no); else no(new Error("ไฟล์ " + id + ".js ไม่มีข้อมูลสัตว์")); };
      s.onerror = () => no(new Error("โหลดไฟล์ " + s.src + " ไม่ได้"));
      document.head.appendChild(s);
    });
    pets.set(id, p);
    p.catch(() => pets.delete(id));
    return p;
  }
  function unpackPet(d) {
    const raw = (t) => { const b = atob(t), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
    const g = new THREE.InstancedBufferGeometry(), q = new Int16Array(raw(d.p)), P = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) P[i] = q[i] * d.s;
    const t = new Uint8Array(raw(d.t)), n = t.length / 4, T4 = new Float32Array(t.length), Fu = new Float32Array(n);
    for (let i = 0; i < n; i++) { T4[i * 4] = t[i * 4] / 255; T4[i * 4 + 1] = t[i * 4 + 1] / 255; T4[i * 4 + 3] = t[i * 4 + 3] / 255; Fu[i] = t[i * 4 + 2] / 127.5; }
    g.setAttribute("position", new THREE.BufferAttribute(P, 3));
    const nq = new Int8Array(raw(d.n)), N = new Float32Array(nq.length); for (let i = 0; i < nq.length; i++) N[i] = nq[i] / 127;
    g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(raw(d.u)), 2, true));
    g.setAttribute("aTone", new THREE.BufferAttribute(T4, 4)); g.setAttribute("aFur", new THREE.BufferAttribute(Fu, 1));
    g.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint8Array(raw(d.j)), 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(raw(d.w)), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(d.i)), 1));
    const sh = new Float32Array(SHELLS + 1); for (let i = 0; i <= SHELLS; i++) sh[i] = i;
    g.setAttribute("aShell", new THREE.InstancedBufferAttribute(sh, 1));
    g.userData = { furry: d.f !== 0 }; g.instanceCount = d.f === 0 ? 1 : LIT.uLayers.value + 1;
    clayCache.set(g.uuid, g);
    return new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => { const map = new THREE.Texture(im); map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 4; map.needsUpdate = true; ok({ geometry: g, map: map }); };
      im.onerror = () => no(new Error("อ่านภาพผิวสัตว์ไม่ได้"));
      im.src = d.m;
    });
  }
  function buildPet(spec, variant, onMiss) {
    const J = RIGS[spec.id], look = LOOK_OF[spec.id] || ["fur", 1.6], grow = 1.14, up = grow / (spec.scale || 1);
    const root = new THREE.Group(), tilt = new THREE.Group(), bob = new THREE.Group(), yaw = new THREE.Group();
    tilt.rotation.x = TILT; root.add(tilt);
    const shadow = new THREE.Mesh(DISC, flatMat(0x120a18, 0.45));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.4;
    tilt.add(shadow); tilt.add(bob); bob.add(yaw);
    const squish = new THREE.Group(), own = new THREE.Group(); own.scale.setScalar(up); yaw.add(squish); squish.add(own);
    const joint = (k, host, base) => { const g = new THREE.Group(), p = J[k], b = base ? J[base] : [0, 0, 0]; g.position.set(p[0] - b[0], p[1] - b[1], p[2] - b[2]); host.add(g); return g; };
    const body = new THREE.Group(); own.add(body);
    const head = joint("head", own), legs = [], knees = [];
    const limbs = (J.limbs || []).map((l, i) => ({ kind: l[0], phase: l[1], pivot: joint("m" + i, own) }));
    ["fl", "fr", "bl", "br"].forEach((k) => { const h = joint(k, own); legs.push(h); knees.push(joint(k + "k", h, k)); });
    const tail = joint("tail", own), tail2 = joint("tail2", tail, "tail");
    const ears = [joint("earl", head, "head"), joint("earr", head, "head")], eyes = J.nohead ? [joint("eyel", own), joint("eyer", own)] : [joint("eyel", head, "head"), joint("eyer", head, "head")];
    const bones = [body, head].concat(legs, knees, [tail, tail2], ears, eyes, limbs.map((l) => l.pivot));
    const names = ["", "head", "fl", "fr", "bl", "br", "flk", "frk", "blk", "brk", "tail", "tail2", "earl", "earr", "eyel", "eyer"].concat(limbs.map((l, i) => "m" + i));
    const rest = names.map((k) => k ? new THREE.Matrix4().makeTranslation(-J[k][0], -J[k][1], -J[k][2]) : new THREE.Matrix4());
    const size = J.size;
    const foot = [size[0] * 0.95 * grow, size[2] * 0.42 * grow];
    shadow.scale.set(foot[0], foot[1], 1);
    const parts = {
      foot: foot, root: root, tilt: tilt, bob: bob, yaw: yaw, shadow: shadow, bodyGroup: squish, breath: body,
      legs: (J.nolegs ? [] : legs).map((g, i) => ({ pivot: g, knee: knees[i], bend: J.bend == null ? 1 : J.bend, back: i > 1, base: 0, phase: i === 0 || i === 3 ? 0 : Math.PI })).concat(limbs.filter((l) => l.kind === "leg").map((l) => ({ pivot: l.pivot, base: 0, phase: l.phase }))),
      ears: J.noears ? [] : ears, eyes: eyes, wings: limbs.filter((l) => l.kind === "wing").map((l) => l.pivot), tentacles: limbs.filter((l) => l.kind === "tent").map((l) => l.pivot), extras: {}, head: head, tail: tail, tail2: tail2, bodyY: J.fl[1]
    };
    const quad = !J.nolegs, paws = limbs.map((l, i) => [l.kind, i]).filter((l) => l[0] === "leg"), low = quad ? Math.min(J.fl[1], J.bl[1]) : paws.length ? J["m" + paws[0][1]][1] : 4, tall = quad && J.fl[1] > J.bl[1] * 1.6;
    parts.geo = {
      quad: quad, tall: tall, upright: spec.id === "penguin", ll: low * up, zf: quad ? J.fl[2] * up : 0, zb: quad ? J.bl[2] * up : 0, tz: J.tail[2] * up, h: size[1] * up, w: size[0] * 0.8 * up, reach: Math.abs(J.head[2]) * up + size[0] * 0.8 * up,
      rear: quad && !tall ? 1.12 : 0.26, neck: J.nohead ? 0 : 1, head: { x: J.head[0], y: J.head[1], z: J.head[2] }
    };
    root.scale.setScalar(spec.scale * SIZE);
    parts.height = size[1] * SIZE * grow; parts.float = spec.float || 0;
    const asIs = J.natural ? variant && variant.id === J.natural : !(variant && variant.color);
    const dye = variant && !asIs ? [J.coat, variant.color && variant.color.main != null ? variant.color.main : spec.color.main] : null;
    fetchPet(spec.id).then((a) => {
      const m = new THREE.SkinnedMesh(a.geometry, skinMat("fur", { gloss: J.gloss || 0.12, len: look[1] || 1.6, hide: { wet: 1, hide: 1, scaly: 2, crust: 3 }[look[0]] || 0, toned: true, pet: 1, map: a.map, dye: dye }));
      m.frustumCulled = false;
      m.bind(new THREE.Skeleton(bones, rest), new THREE.Matrix4());
      return furReady(m, dye ? 1 : 0).then(() => {
        m.onBeforeRender = (r, sc, cam, g, mat) => {
          const at = root.position, c = parts.owner, wet = c && c.swim && !c.swim.jump;
          mat.uniforms.uDip.value.set(at.y * COS_TILT + (at.z - 2000) * SIN_TILT, wet ? 1 + (c.born % 6.28318) * 2 : 0, COS_TILT);
          mat.uniformsNeedUpdate = true;
        };
        own.add(m); parts.skin = m;
      });
    }).catch((e) => { parts.fail = true; console.error("[critters] ใช้โมเดลสัตว์ " + spec.id + " ไม่ได้: " + e.message); });
    return parts;
  }
  const furs = {};
  function furReady(m, k) {
    return furs[k] || (furs[k] = window.KUJU_WARM(renderer, () => {
      const s = new THREE.Scene();
      s.add(m);
      renderer.render(s, camera);
      s.remove(m);
    }));
  }
  function buildModel(spec, variant) {
    return buildPet(spec, variant);
  }

  function spriteTexture(draw) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    draw(cv.getContext("2d"));
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  const TEX_HEART = spriteTexture((x) => {
    x.fillStyle = "#ff6f96";
    x.beginPath(); x.moveTo(32, 54);
    x.bezierCurveTo(2, 34, 8, 8, 32, 22);
    x.bezierCurveTo(56, 8, 62, 34, 32, 54);
    x.fill();
  });
  const TEX_STAR = spriteTexture((x) => {
    x.fillStyle = "#ffe066"; x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 28 : 12;
      x[i ? "lineTo" : "moveTo"](32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
    }
    x.closePath(); x.fill();
  });
  const TEX_PETAL = spriteTexture((x) => {
    const g = x.createRadialGradient(32, 26, 2, 32, 32, 28);
    g.addColorStop(0, "#ffe6f2"); g.addColorStop(1, "#ff9dc6");
    x.fillStyle = g;
    x.beginPath(); x.ellipse(32, 32, 14, 22, 0, 0, Math.PI * 2); x.fill();
  });
  const TEX_PAW = spriteTexture((x) => {
    x.fillStyle = "rgba(120,80,110,.85)";
    x.beginPath(); x.ellipse(32, 40, 13, 10, 0, 0, Math.PI * 2); x.fill();
    [[18, 22, 5], [28, 17, 5.5], [39, 17, 5.5], [48, 23, 5]].forEach((p) => {
      x.beginPath(); x.ellipse(p[0], p[1], p[2], p[2] * 1.15, 0, 0, Math.PI * 2); x.fill();
    });
  });
  const TEX_CHIP = spriteTexture((x) => {
    x.fillStyle = "rgba(255,255,255,.85)";
    x.beginPath(); x.moveTo(32, 8); x.lineTo(54, 30); x.lineTo(36, 56); x.lineTo(12, 36);
    x.closePath(); x.fill();
  });
  const TEX_ZZZ = spriteTexture((x) => {
    x.fillStyle = "#cfd8ff";
    x.font = "bold 46px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("z", 32, 34);
  });
  const TEX_DUST = spriteTexture((x) => {
    x.fillStyle = "rgba(226,214,236,.9)";
    [[22, 34, 13], [40, 30, 15], [32, 44, 11], [46, 42, 9], [16, 44, 8]].forEach((p) => {
      x.beginPath(); x.arc(p[0], p[1], p[2], 0, Math.PI * 2); x.fill();
    });
  });

  const puffs = [];
  function spawnPuff(x, y, tex, count, opts) {
    const o = opts || {};
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex, transparent: true, depthWrite: false, depthTest: false
      }));
      const size = o.size || 18;
      s.scale.set(size, size, 1);
      s.position.set(x + rand(-8, 8), -y, 900);
      scene.add(s);
      puffs.push({
        sprite: s, life: 0, max: o.max || 0.9,
        vx: o.vx != null ? o.vx : rand(-24, 24),
        vy: o.vy != null ? o.vy : rand(46, 82),
        spin: tex === TEX_NOTE || tex === TEX_HEART ? rand(-0.3, 0.3) : rand(-1.6, 1.6), size: size
      });
    }
  }

  const petals = [];
  (function makePetals() {
    const n = REDUCED_MOTION || window.KUJU_MODELS ? 0 : 34;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: TEX_PETAL, transparent: true, opacity: rand(0.35, 0.8), depthWrite: false
      }));
      const size = rand(8, 17);
      s.scale.set(size, size, 1);
      s.position.set(rand(0, W), -rand(-H, H), rand(-500, -100));
      scene.add(s);
      petals.push({ sprite: s, vy: rand(22, 55), sway: rand(0.4, 1.5), phase: rand(0, 6.28), drift: rand(-18, 18) });
    }
  })();

  const props = [];

  const TREATS = [
    {
      id: "meat", shadow: 10,
      build: (g) => {
        const b = part(g, { kind: "ivory", gloss: 0.35, k: 1.4 });
        put(b, ellipsoid(1.35, 7, 1.35, 0xeadcc0), 7.4, 9.4, 0, 0, 0, -0.95);
        put(b, ellipsoid(2.1, 2.1, 2.0, 0xefe3ca), 12.6, 11.9, 1.1); put(b, ellipsoid(2.1, 2.1, 2.0, 0xefe3ca), 11.6, 14.2, -0.9);
        const m = part(g, { kind: "roast", gloss: 0.7, k: 4, rough: 0.9, grain: 0.42 });
        put(m, ellipsoid(8, 6.4, 6.8, 0x9c4f22), -1.6, 6.4, 0); put(m, ellipsoid(4.6, 3.4, 3.6, 0xa85a28), 5, 8.6, 0, 0, 0, 0.55);
        put(m, ellipsoid(1.6, 2.4, 2.4, 0xd9a878, { paint: 1 }), 8.4, 10.6, 0, 0, 0, 0.55); put(m, ellipsoid(4, 2.6, 4, 0x4e2010, { paint: 1 }), -4, 11, 2);
      }
    },
    {
      id: "apple", shadow: 8,
      build: (g) => {
        const a = part(g, { kind: "wet", gloss: 0.8, k: 3, ck: 3, ragged: 3, edge: 5 });
        put(a, ellipsoid(7.6, 6.9, 7.6, 0xb01418), 0, 7.4, 0); put(a, ellipsoid(5.2, 4.4, 5.2, 0xa81216), 0, 4.2, 0);
        put(a, ellipsoid(2.2, 2.6, 2.2, 0x8a7a22, { cut: 1 }), 0, 15, 0);
        put(a, ellipsoid(3.6, 3.4, 3.6, 0xc8a02c, { paint: 1 }), 0, 13.6, 0); put(a, ellipsoid(1.5, 5, 3, 0xd8752a, { paint: 1 }), 6.6, 9, 3.4);
        put(g, solid(CYL, 0.42, 5, 0.42, 0x4a3018, { kind: "wood" }), 0.5, 14.8, 0, 0, 0, -0.22);
        const l = part(g, { kind: "wet", gloss: 0.4, k: 0.5 }); put(l, ellipsoid(3.4, 0.35, 1.7, 0x3f8a2c), 3.6, 16.2, 0.4, 0.3, 0.2, 0.35);
      }
    },
    {
      id: "cookie", shadow: 9,
      build: (g) => {
        const c = part(g, { kind: "bread", gloss: 0.12, k: 2, rough: 1.7, grain: 0.42, fine: 0.8, ck: 0.5 });
        put(c, ellipsoid(9, 2.7, 9, 0xb87a3c), 0, 2.2, 0); put(c, solid(CYL, 8.4, 2.2, 8.4, 0xa8682e), 0, 1.6, 0);
        put(c, ellipsoid(6, 2.4, 6, 0xd09a58, { paint: 1 }), 0, 4.6, 0);
        [[3.4, 2.4], [-3.8, 2], [0.4, -3.4], [5, -3.2], [-2, -0.6], [-5.4, -3], [0.8, 5.6], [5.8, 0.8]].forEach((p, i) => put(g, ellipsoid(1.5, 1.1, 1.3, 0x2c1509, { kind: "wet", gloss: 0.6 }), p[0], 4.5 - Math.hypot(p[0], p[1]) * 0.15, p[1], 0, i, 0.2));
      }
    },
    {
      id: "carrot", shadow: 7,
      build: (g) => {
        const s = new THREE.Group(); s.rotation.set(0, 0.5, -1.12); s.position.set(-5, 3.4, 0); g.add(s);
        const c = part(s, { kind: "wet", gloss: 0.4, k: 2, rings: 1.9, fine: 0.8 });
        put(c, solid(CONE, 3.5, 16, 3.5, 0xe2690f), 0, 11, 0, Math.PI, 0, 0); put(c, ellipsoid(3.4, 2.4, 3.4, 0xdc6410), 0, 11, 0); put(c, ellipsoid(1.6, 1, 1.6, 0x6a5a1a, { paint: 1 }), 0, 13.2, 0);
        const leaves = [];
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9, t = 0.18 + (i % 3) * 0.16, L = 8 + (i % 3) * 1.6, x = Math.cos(a) * Math.sin(t), z = Math.sin(a) * Math.sin(t), y = Math.cos(t);
          leaves.push({ c: 0x4d7a24, m: shapeAt(CYL, [0.28, L, 0.28], [x * L / 2, 12.6 + y * L / 2, z * L / 2], [Math.sin(a) * t, 0, -Math.cos(a) * t]) });
          for (let j = 0; j < 7; j++) { const q = 0.4 + j * 0.1; leaves.push({ c: j % 2 ? 0x4f9430 : 0x3b7a22, m: shapeAt(BALL, [1.35 - j * 0.1, 0.22, 0.6], [x * L * q + (j % 2 ? 1 : -1) * 0.9, 12.6 + y * L * q, z * L * q], [0.2, j, (j % 2 ? 1 : -1) * 0.7]) }); }
        }
        s.add(bulk(leaves, skinMat("skin", { toned: true, gloss: 0.25 })));
      }
    },
    {
      id: "fish", shadow: 10,
      build: (g) => {
        const side = new THREE.Group(); side.rotation.y = 1.35; g.add(side);
        const b = part(side, { kind: "scale", gloss: 0.9, k: 3, edge: 4 });
        put(b, ellipsoid(3, 4.6, 9, 0x6f93a8), 0, 5.6, 0); put(b, ellipsoid(1.3, 2, 5, 0x6f93a8), 0, 6, 7); put(b, ellipsoid(2.6, 3.6, 4, 0x7a98a8), 0, 5.4, -5);
        put(b, ellipsoid(4, 3.6, 12, 0xe4e6e2, { paint: 1 }), 0, 2.4, 0); put(b, ellipsoid(4, 2, 12, 0x2f5068, { paint: 1 }), 0, 10.4, 0); put(b, ellipsoid(4, 5, 0.35, 0x3a4a54, { paint: 1 }), 0, 5.4, -4.6);
        const f = part(side, { kind: "wet", gloss: 0.5, k: 0.8, rough: 0.5, grain: 1.4 });
        put(f, ellipsoid(0.4, 5, 2, 0x5a7f94), 0, 9, 12, 0.75); put(f, ellipsoid(0.4, 5, 2, 0x5a7f94), 0, 3.6, 12, -0.75);
        const d = part(side, { kind: "wet", gloss: 0.5, k: 0.8 }); put(d, ellipsoid(0.4, 2.8, 4, 0x4c7288), 0, 10.4, 0.5, 0.18); put(d, ellipsoid(0.4, 1.8, 2, 0x86a4b0), 0, 1.4, 2.6);
        [-1, 1].forEach((s) => { put(side, solid(BALL, 0.5, 1.2, 1.2, 0xffffff, { kind: "eye", tint: 0xc8b070 }), s * 2.25, 6.6, -6.4, 0, s * -1.45, 0); put(side, ellipsoid(0.4, 1.3, 2.4, 0x86a4b0, { kind: "wet", gloss: 0.5 }), s * 3, 4.6, -1.8, 0.6, s * 0.4, 0); });
      }
    },
    {
      id: "cheese", shadow: 9,
      build: (g) => {
        const s = new THREE.Group(); s.rotation.y = 0.5; g.add(s);
        const w = part(s, { kind: "wet", gloss: 0.35, k: 0.5, fine: 0.7, ck: 0.4 });
        const tri = geo("wedge", () => form(new THREE.BufferGeometry(), "wedge")); const m = new THREE.Mesh(tri, mat(0xe8ac2a)); m.scale.set(17, 9, 15); put(w, m, 0, 4.6, 0);
        [[-6, 8.6, 1.5, 2], [1, 9.4, 0.4, 1.4], [-2, 3, 7, 2.3], [3.4, 6, 4.4, 1.3], [-7.4, 3.6, 5.6, 1.4], [-5.6, 9, -3.4, 1.2], [5.2, 2.6, 3.6, 1.2]].forEach((p) => put(w, ellipsoid(p[3], p[3], p[3], 0xb87a14, { cut: 1 }), p[0], p[1], p[2]));
        put(w, ellipsoid(2, 9, 12, 0xc87c1c, { paint: 1 }), -9.4, 4, 0);
      }
    },
    {
      id: "donut", shadow: 10,
      build: (g) => {
        const d = part(g, { kind: "bread", gloss: 0.18, k: 1, rough: 0.35, grain: 0.4, edge: 1 });
        put(d, solid(hoop(0.44), 7, 7, 7, 0xb8722e), 0, 3.3, 0, Math.PI / 2); put(d, solid(hoop(0.10), 10.1, 10.1, 10.1, 0xe2bd84, { paint: 1 }), 0, 3.1, 0, Math.PI / 2);
        const i = part(g, { kind: "wet", gloss: 0.95, k: 1, rough: 2.0, grain: 0.36, fine: 0.8 }); put(i, solid(hoop(0.39), 7, 7, 7, 0xe06a94), 0, 4.5, 0, Math.PI / 2);
        const bits = []; for (let k = 0; k < 34; k++) { const a = k * 2.4, r = 7 + (hash3(k, 1, 1) - 0.5) * 3.6; bits.push({ c: [0xfff4e0, 0xf5c22c, 0x4fb8d8, 0x7ac04a, 0xf0803a][k % 5], m: shapeAt(BALL, [0.95, 0.32, 0.32], [Math.cos(a) * r, 4.6 + Math.sqrt(Math.max(0, 7.8 - (r - 7) * (r - 7))), Math.sin(a) * r], [0, k * 1.7, 0]) }); }
        g.add(bulk(bits, skinMat("skin", { toned: true, gloss: 0.5 })));
      }
    },
    {
      id: "cupcake", shadow: 8,
      build: (g) => {
        const c = part(g, { kind: "skin", gloss: 0.15, k: 1, ribs: 22, fine: 0.62 }); put(c, solid(CONE, 9.6, 17, 9.6, 0xc85a72), 0, 7.4, 0, Math.PI, 0, 0); put(c, ellipsoid(14, 8, 14, 0xc85a72, { cut: 1 }), 0, -7.8, 0);
        const b = part(g, { kind: "bread", k: 2, rough: 0.8, grain: 0.6 }); put(b, ellipsoid(7.6, 2.6, 7.6, 0xb27434), 0, 7.6, 0);
        const f = part(g, { kind: "wet", gloss: 0.45, k: 0.7, fine: 0.72 });
        for (let k = 0; k < 26; k++) { const t = k / 25, a = t * 15.5, r = 5.4 * (1 - t) + 0.2; put(f, ellipsoid(2.5 - t * 1.1, 1.9 - t * 0.7, 2.5 - t * 1.1, 0xf6e2d6), Math.cos(a) * r, 9.4 + t * 8, Math.sin(a) * r); }
        put(g, ellipsoid(2.1, 2, 2.1, 0xa00c1c, { kind: "wet", gloss: 1 }), 0, 19, 0); put(g, solid(CYL, 0.18, 5, 0.18, 0x4a5a20, { hard: 1 }), 0.9, 22.4, 0, 0, 0, -0.35);
      }
    },
    {
      id: "honey", shadow: 9,
      build: (g) => {
        const p = part(g, { kind: "ivory", gloss: 0.7, k: 1.4, edge: 1.2 }); put(p, ellipsoid(7.4, 6.6, 7.4, 0xa85a2a), 0, 6.8, 0); put(p, solid(CYL, 5, 3.4, 5, 0x9c5224), 0, 12.6, 0); put(p, solid(hoop(0.16), 5.1, 5.1, 5.1, 0xb4683a), 0, 14, 0, Math.PI / 2); put(p, ellipsoid(8, 1.1, 8, 0xe8d2a4, { paint: 1 }), 0, 7.4, 0);
        const h = part(g, { kind: "jelly", gloss: 1, k: 1.6 });
        put(h, ellipsoid(5.2, 1.5, 5.2, 0xf0a010), 0, 14.2, 0); [[4.6, 11.4, 2.2, 2.7], [-2.6, 11.8, 4.8, 2.1], [1.6, 9.8, 6.3, 4]].forEach((q) => put(h, ellipsoid(0.95, q[3], 0.95, 0xf0a010), q[0], q[1], q[2]));
        const s = new THREE.Group(); s.position.set(1, 14, -1); s.rotation.z = -0.5; g.add(s); put(s, solid(CYL, 0.5, 12, 0.5, 0xb58246, { kind: "wood" }), 0, 5, 0);
      }
    },
    {
      id: "seeds", shadow: 9,
      build: (g) => {
        [[0, 2.7, 0.4, 0.3], [5, 2.6, 2.2, 1.2], [-4.6, 2.6, 2.6, -0.9], [1.6, 2.6, -4.6, 2.4], [-0.6, 6.6, -0.8, -0.4]].forEach((p) => {
          const s = new THREE.Group(); s.position.set(p[0], p[1], p[2]); s.rotation.set(0.35, p[3] * 0.5, 2.0 + p[3] * 0.25); g.add(s);
          const n = part(s, { kind: "wet", gloss: 0.85, k: 1.2, edge: 1 }); put(n, ellipsoid(2.5, 3.5, 2.5, 0x8a4a1c), 0, 0, 0); put(n, ellipsoid(0.5, 0.9, 0.5, 0x5a2c10), 0, -3.4, 0);
          const c = part(s, { kind: "scale", gloss: 0.1, k: 0.8, rough: 0.5, grain: 1.6 }); put(c, ellipsoid(2.9, 1.7, 2.9, 0x7a5a34), 0, 2.2, 0); put(c, solid(CYL, 0.4, 2, 0.4, 0x5c4226), 0, 4.2, 0, 0, 0, 0.2);
        });
      }
    }
  ];

  const TOYS = [
    { id: "ball", shadow: 11, roll: true, build: (spin) => { put(spin, ellipsoid(10.5, 10.5, 10.5, 0xffffff, { kind: "ball", gloss: 0.85 })); } },
    {
      id: "yarn", shadow: 11, roll: true,
      build: (spin) => {
        const w = [], tint = [0x7c4fb0, 0x8a5cc0, 0x6e449e];
        for (let i = 0; i < 44; i++) { const f = Math.floor(i / 7) * 1.37, q = (i % 7 - 3) * 1.65, r = Math.sqrt(94 - q * q); const m = shapeAt(hoop(0.085), [r, r, r], [0, 0, 0], [f * 1.3, f * 2.1, f]); m.translateZ(q); w.push({ c: tint[i % 3], m: m }); }
        w.push({ c: tint[0], m: shapeAt(hoop(0.17, 2.4), [5, 5, 5], [9, -8.6, 5], [Math.PI / 2, 0, 0.4]) });
        spin.add(bulk(w, skinMat("yarn", { toned: true, gloss: 0.08 }))); put(spin, ellipsoid(9.2, 9.2, 9.2, 0x4c2c74, { kind: "yarn", gloss: 0 }));
      }
    },
    {
      id: "bone", shadow: 12, roll: false,
      build: (spin) => {
        const b = part(spin, { kind: "ivory", gloss: 0.4, k: 2.2, rough: 0.5, grain: 0.5 }); put(b, ellipsoid(10, 2.4, 2.5, 0xe6d3ae)); put(b, solid(CYL, 2.1, 15, 2.1, 0xe6d3ae), 0, 0, 0, 0, 0, Math.PI / 2);
        [-1, 1].forEach((x) => [-1, 1].forEach((z) => put(b, ellipsoid(3.1, 2.9, 3.1, 0xeddcbc), x * 9, 0, z * 2.7)));
      }
    },
    {
      id: "feather", shadow: 9, roll: false,
      build: (spin) => {
        put(spin, solid(CYL, 0.75, 22, 0.75, 0xa87848, { kind: "wood" }), -3, -1, 0, 0, 0, -0.62);
        put(spin, ellipsoid(1.5, 1.5, 1.5, 0xd8a838, { kind: "metal", gloss: 0.8 }), 3.6, 8.4, 0);
        [[0x2f8fb8, 0.35], [0xc84a78, 0.95], [0xe0a030, 1.5]].forEach((f, i) => {
          const t = plate("quill" + f[0], 64, 256, (x) => {
            for (let k = 0; k < 90; k++) { const q = k / 89, y = 236 - q * 226, w = 28 * Math.sin(Math.min(1, q * 1.25 + 0.12) * 2.6) * (0.86 + 0.14 * hash3(k, 2, 2)); [-1, 1].forEach((s) => { x.strokeStyle = css(f[0], 0.62 + 0.55 * hash3(k, 7, s)); x.lineWidth = 3.4; x.beginPath(); x.moveTo(32, y); x.quadraticCurveTo(32 + s * w * 0.6, y - 3, 32 + s * w, y - 15); x.stroke(); }); }
            x.strokeStyle = "#f2e6d0"; x.lineWidth = 2.6; x.beginPath(); x.moveTo(32, 254); x.lineTo(32, 16); x.stroke();
          });
          const h = new THREE.Group(); h.position.set(3.8, 8.8, i - 1); h.rotation.z = 0.35 - f[1]; spin.add(h);
          const m = put(h, new THREE.Mesh(LEAF, mat(0xffffff, { kind: "print", map: t, gloss: 0.2 })), 0, 0, 0, Math.PI / 2, 0, Math.PI / 2); m.scale.set(15, 15, 5); m.geometry = geo("plume", () => { const g = new THREE.PlaneGeometry(1, 1, 2, 10); const p = g.attributes.position; for (let v = 0; v < p.count; v++) { const y = p.getY(v) + 0.5; p.setXYZ(v, p.getX(v), y, Math.sin(y * 1.6) * 0.18); } g.computeVertexNormals(); return g; });
          m.rotation.set(0, 0, 0); m.scale.set(4.6, 15, 6);
        });
      }
    },
    {
      id: "block", shadow: 11, roll: false,
      build: (spin) => {
        const face = (ch, ink) => mat(0xffffff, { kind: "print", gloss: 0.3, map: plate("block" + ch + ink, 128, 128, (x) => {
          x.fillStyle = "#d9ae74"; x.fillRect(0, 0, 128, 128);
          for (let i = 0; i < 46; i++) { x.strokeStyle = "rgba(120,72,28," + (0.08 + 0.16 * hash3(i, 1, 9)) + ")"; x.lineWidth = 1 + hash3(i, 4, 1) * 2; x.beginPath(); const y = hash3(i, 2, 5) * 128; x.moveTo(0, y); x.bezierCurveTo(40, y + 5, 90, y - 6, 128, y + 2); x.stroke(); }
          x.strokeStyle = css(ink, 1); x.lineWidth = 9; x.strokeRect(13, 13, 102, 102); x.strokeStyle = "rgba(70,36,10,.55)"; x.lineWidth = 6; x.strokeRect(0, 0, 128, 128);
          x.fillStyle = css(ink, 1); x.font = "700 76px Kodchasan, Anuphan, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, 64, 68);
        }) });
        const m = new THREE.Mesh(BOX, [face("U", 0x1f6a9c), face("J", 0x2f7a3a), face("K", 0xb8322a), face("K", 0xb8322a), face("K", 0xb8322a), face("U", 0x1f6a9c)]);
        m.scale.set(16, 16, 16); m.rotation.y = 0.5; m.position.y = -3; spin.add(m);
      }
    },
    {
      id: "bell", shadow: 10, roll: true,
      build: (spin) => {
        const b = part(spin, { kind: "metal", gloss: 0.85, k: 0.7, fine: 0.7, ck: 0.35 }); put(b, ellipsoid(9.2, 9.2, 9.2, 0xd89c1e)); put(b, solid(hoop(0.055), 9.4, 9.4, 9.4, 0xe0a828), 0, 0, 0, Math.PI / 2);
        put(b, ellipsoid(0.9, 7, 11, 0x2a1602, { cut: 1 }), 0, -7.4, 0); put(b, ellipsoid(1.9, 1.9, 1.9, 0x2a1602, { cut: 1 }), 0, -2.6, -8.6); put(b, ellipsoid(1.9, 1.9, 1.9, 0x2a1602, { cut: 1 }), 0, -2.6, 8.6);
        put(spin, solid(hoop(0.22), 2.8, 2.8, 2.8, 0xc88c18, { kind: "metal", gloss: 0.8 }), 0, 11, 0);
      }
    }
  ];

  const TREAT_BY_ID = new Map(TREATS.map((t) => [t.id, t]));
  const TOY_BY_ID = new Map(TOYS.map((t) => [t.id, t]));

  function buildPropMesh(kind, def) {
    const g = new THREE.Group();
    const tilt = new THREE.Group();
    tilt.rotation.x = TILT;
    g.add(tilt);

    const sh = new THREE.Mesh(DISC, flatMat(0x120a18, 0.45));
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.3;
    sh.scale.set(def.shadow, def.shadow, 1);
    tilt.add(sh);

    const hop = new THREE.Group();
    tilt.add(hop);

    if (kind === "food") {
      def.build(hop);
    } else {
      const spin = new THREE.Group();
      spin.position.y = def.shadow;
      hop.add(spin);
      def.build(spin);
      g.userData.spin = spin;
    }
    fuse(hop, LOOKS.wet);
    g.userData.hop = hop;
    g.userData.shadow = sh;
    return g;
  }

  function nudgeOutOfCards(x, y) {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (!insideRect(o, x, y, PAD)) continue;
      const dl = x - (o.l - PAD), dr = (o.r + PAD) - x;
      const dt = y - (o.t - PAD), db = (o.b + PAD) - y;
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) x = o.l - PAD - 2;
      else if (m === dr) x = o.r + PAD + 2;
      else if (m === dt) y = o.t - PAD - 2;
      else y = o.b + PAD + 2;
    }
    return { x: clamp(x, 30, Math.max(40, W - 30)), y: clamp(y, floorTop() + 10, Math.max(floorTop() + 20, H - 20)) };
  }

  function addProp(kind, x, y, defId) {
    if (props.length >= MAX_PROPS) {
      removeProp(props[0]);
    }
    const table = kind === "food" ? TREATS : TOYS;
    const byId = kind === "food" ? TREAT_BY_ID : TOY_BY_ID;
    let def;
    if (defId != null) {
      def = byId.get(defId);
      if (!def) {
        console.error("[critters] ไม่รู้จัก " + kind + " ชนิด:", defId);
        return null;
      }
    } else {
      def = pickOne(table);
    }

    const spot = nudgeOutOfCards(x, y);
    const mesh = buildPropMesh(kind, def);
    scene.add(mesh);
    const p = {
      kind: kind, mesh: mesh, def: def,
      x: spot.x, y: spot.y, vx: 0, vy: 0,
      bites: kind === "food" ? 3 : 0, born: 0, drop: 26,
      spin: 0, held: false
    };
    props.push(p);
    updateCount();
    spawnPuff(spot.x, spot.y, TEX_STAR, 3, { size: 11 });
    return p;
  }

  function removeProp(p) {
    scene.remove(p.mesh);
    const i = props.indexOf(p);
    if (i >= 0) props.splice(i, 1);
    updateCount();
  }

  function updateProps(dt) {
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      p.born += dt;

      if (p.held) {
        p.vx = 0; p.vy = 0;
        p.mesh.userData.hop.position.y = -p.def.shadow * 0.8;
        p.mesh.userData.shadow.material.opacity = 0;
        p.mesh.position.set(p.x, -p.y, 11500);
        if (p.def.roll) p.mesh.userData.spin.rotation.z += Math.sin(p.born * 3) * dt * 0.4;
        continue;
      }
      p.mesh.userData.shadow.material.opacity = 0.5;

      if (p.kind === "toy") {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const f = Math.pow(0.28, dt);
        p.vx *= f; p.vy *= f;
        const pen = roam();
        if (p.x < pen.l + 14 && p.vx < 0) { p.x = pen.l + 14; p.vx = -p.vx * 0.6; }
        if (p.x > pen.r - 14 && p.vx > 0) { p.x = pen.r - 14; p.vx = -p.vx * 0.6; }
        if (p.y < floorTop() + 8 && p.vy < 0) { p.y = floorTop() + 8; p.vy = -p.vy * 0.6; }
        if (p.y > pen.b - 12 && p.vy > 0) { p.y = pen.b - 12; p.vy = -p.vy * 0.6; }
        for (let j = 0; j < obstacles.length; j++) {
          const o = obstacles[j];
          if (!insideRect(o, p.x, p.y, PAD)) continue;
          const dl = p.x - (o.l - PAD), dr = (o.r + PAD) - p.x;
          const dt2 = p.y - (o.t - PAD), db = (o.b + PAD) - p.y;
          const m = Math.min(dl, dr, dt2, db);
          if (m === dl) { p.x = o.l - PAD; p.vx = -Math.abs(p.vx) * 0.6; }
          else if (m === dr) { p.x = o.r + PAD; p.vx = Math.abs(p.vx) * 0.6; }
          else if (m === dt2) { p.y = o.t - PAD; p.vy = -Math.abs(p.vy) * 0.6; }
          else { p.y = o.b + PAD; p.vy = Math.abs(p.vy) * 0.6; }
        }
        const spin = p.mesh.userData.spin;
        if (spin) {
          if (p.def.roll) {
            spin.rotation.x -= (p.vy * dt) / 10;
            spin.rotation.z -= (p.vx * dt) / 10;
          } else {
            p.spin += Math.hypot(p.vx, p.vy) * dt * 0.055;
            spin.rotation.y = p.spin;
          }
        }
      }

      if (p.drop > 0) {
        p.fall = (p.fall || 0) + dt * gravity() / propPx(p.y);
        p.drop -= dt * p.fall;
        if (p.kind === "food") p.x = clamp(p.x + p.vx * dt, 26, W - 26);
        if (p.drop <= 0) {
          p.drop = 0;
          if (p.fall > 170) { p.fall *= p.kind === "toy" && p.def.roll ? -0.55 : -0.26; p.drop = 0.01; p.vx *= 0.8; }
          else { p.fall = 0; if (p.kind === "food") { const at = nudgeOutOfCards(p.x, p.y); p.x = at.x; p.y = at.y; p.vx = 0; } }
        }
        p.mesh.userData.hop.position.y = p.drop;
        const high = clamp(1 - p.drop / 260, 0.3, 1);
        p.mesh.userData.shadow.scale.set(p.def.shadow * high, p.def.shadow * high, 1);
        p.mesh.userData.shadow.material.opacity = 0.45 * high;
      }

      p.mesh.scale.setScalar(depthAt(p.y) * PROP_SIZE);
      p.mesh.position.set(p.x, -p.y, p.mesh.position.z);

      if (p.kind === "food" && p.bites <= 0) { removeProp(p); }
    }
  }

  const critters = [];

  function pickVariant(spec) {
    if (!spec.variants || !spec.variants.length) return null;
    const used = {};
    critters.forEach((c) => {
      if (c.spec.id === spec.id && c.variant) used[c.variant.id] = true;
    });
    const free = spec.variants.filter((v) => !used[v.id]);
    return pickOne(free.length ? free : spec.variants);
  }

  function spawn(speciesId, atX, atY) {
    const spec = SPECIES_BY_ID.get(speciesId);
    if (!spec) {
      console.error("[critters] ไม่รู้จักสัตว์ id:", speciesId);
      return null;
    }
    if (critters.length >= MAX_CRITTERS) {
      toast(T().full);
      return null;
    }

    const variant = pickVariant(spec);
    const parts = buildModel(spec, variant);
    scene.add(parts.root);

    const spot = freePoint();
    const x = atX != null ? atX : (spot ? spot.x : rand(40, Math.max(60, W - 40)));
    const y = atY != null ? atY : (spot ? spot.y : rand(floorTop() + 20, Math.max(floorTop() + 40, H - 30)));

    const c = {
      spec: spec, variant: variant, parts: parts,
      x: x, y: y, vx: 0, vy: 0,
      heading: rand(-Math.PI, Math.PI),
      speed: spec.trait.speed * rand(0.85, 1.15),
      state: "wander", timer: rand(0.5, 2),
      tx: x, ty: y,
      walkPhase: rand(0, 6.28),
      hop: 0, hopV: 0,
      blink: rand(1.5, 5),
      mood: 0, startle: 0, pawTimer: 0, born: 0,
      target: null,
      chewCard: null,
      biteTimer: 0,
      fed: 0,
      wingPhase: rand(0, 6.28),
      tailPhase: rand(0, 6.28),
      path: null, pathGoal: null,
      pathStamp: -1, pathTimer: 0,
      perch: null, leap: null, skip: null, swim: null, swing: null, swimCool: rand(2, 14), swingCool: rand(3, 16), slope: 0, turn: 0, climbTo: null,
      held: false, fly: 0, size: 1, air: 0, vUp: 0, ang: 0, av: 0, skips: 0, sq: 0, sqv: 0,
      romp: null, foeCool: rand(3, 8), act: null, since: 0, rest: "sit", hug: 0, over: 0, land: 0,
      stuckTimer: 0, lastX: x, lastY: y,
      ignoreProp: null, ignoreUntil: 0
    };
    c.was = ""; parts.owner = c;
    critters.push(c);

    spawnPuff(x, y - parts.height * 0.4, TEX_STAR, 5, { size: 14 });
    updateCount();
    return c;
  }

  function despawn(c) {
    scene.remove(c.parts.root);
    c.parts.root.traverse((o) => {
      if (o.isSprite && o.material) o.material.dispose();
    });
    const i = critters.indexOf(c);
    if (i >= 0) critters.splice(i, 1);
    updateCount();
  }

  function clearAll() {
    while (critters.length) {
      const c = critters[critters.length - 1];
      spawnPuff(c.x, c.y - c.parts.height * 0.4, TEX_STAR, 4, { size: 12 });
      despawn(c);
    }
    while (props.length) removeProp(props[0]);
    toast(T().cleared);
  }

  function spawnAssorted(n, first) {
    const bag = first || shuffled(SPECIES);
    let made = 0;
    for (let i = 0; i < bag.length && made < n; i++) {
      if (spawn(bag[i].id)) made++;
    }
    return made;
  }

  let obstacles = [];
  let chewables = [];
  let navNodes = [];
  let navEdges = [];
  let navStamp = 0;
  let obstacleTimer = 0;
  let avoidOn = window.innerWidth >= AVOID_MIN_WIDTH;

  const PAD = 14;
  const MAX_PUSH = 12;

  function insideRect(o, x, y, pad) {
    return x > o.l - pad && x < o.r + pad && y > o.t - pad && y < o.b + pad;
  }

  function refreshObstacles() {
    avoidOn = window.innerWidth >= AVOID_MIN_WIDTH;
    obstacles = [];
    chewables = [];
    if (!avoidOn) return;
    document.querySelectorAll(OBSTACLE_SELECTOR).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      if (r.bottom < -80 || r.top > H + 80) return;
      const box = { l: r.left, r: r.right, t: r.top, b: r.bottom, el: el };
      obstacles.push(box);
      if (el.matches && el.matches(CHEWABLE_SELECTOR)) chewables.push(box);
    });
    buildNavGraph();
  }

  function avoid(c, ax) {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (!insideRect(o, c.x, c.y, PAD)) continue;
      const dl = c.x - (o.l - PAD), dr = (o.r + PAD) - c.x;
      const dt = c.y - (o.t - PAD), db = (o.b + PAD) - c.y;
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) { ax.x -= 300; c.x -= Math.min(MAX_PUSH, dl); c.vx = Math.min(c.vx, 0); }
      else if (m === dr) { ax.x += 300; c.x += Math.min(MAX_PUSH, dr); c.vx = Math.max(c.vx, 0); }
      else if (m === dt) { ax.y -= 300; c.y -= Math.min(MAX_PUSH, dt); c.vy = Math.min(c.vy, 0); }
      else { ax.y += 300; c.y += Math.min(MAX_PUSH, db); c.vy = Math.max(c.vy, 0); }
    }
  }

  function freePoint() {
    for (let i = 0; i < 16; i++) {
      const x = rand(40, Math.max(60, W - 40));
      const y = rand(floorTop() + 20, Math.max(floorTop() + 40, H - 30));
      let clear = true;
      for (let j = 0; j < obstacles.length; j++) {
        if (insideRect(obstacles[j], x, y, PAD + 8)) { clear = false; break; }
      }
      if (clear) return { x: x, y: y };
    }
    return null;
  }

  function segHitsRect(x0, y0, x1, y1, o, pad) {
    const l = o.l - pad, r = o.r + pad, tp = o.t - pad, bt = o.b + pad;
    const dx = x1 - x0, dy = y1 - y0;
    let t0 = 0, t1 = 1;
    const edges = [[-dx, x0 - l], [dx, r - x0], [-dy, y0 - tp], [dy, bt - y0]];
    for (let i = 0; i < 4; i++) {
      const p = edges[i][0], q = edges[i][1];
      if (p === 0) {
        if (q < 0) return false;
      } else {
        const k = q / p;
        if (p < 0) { if (k > t1) return false; if (k > t0) t0 = k; }
        else { if (k < t0) return false; if (k < t1) t1 = k; }
      }
    }
    return true;
  }

  const DETOUR_GAP = PAD + 12;

  function visible(x0, y0, x1, y1) {
    for (let i = 0; i < obstacles.length; i++) {
      if (segHitsRect(x0, y0, x1, y1, obstacles[i], PAD)) return false;
    }
    return true;
  }

  function buildNavGraph() {
    navNodes = [];
    const g = DETOUR_GAP;
    for (let k = 0; k < obstacles.length; k++) {
      const o = obstacles[k];
      const cand = [
        [o.l - g, o.t - g], [o.r + g, o.t - g],
        [o.l - g, o.b + g], [o.r + g, o.b + g]
      ];
      for (let i = 0; i < cand.length; i++) {
        const x = clamp(cand[i][0], 26, Math.max(30, W - 26));
        const y = clamp(cand[i][1], 72, Math.max(80, H - 22));
        let bad = false;
        for (let j = 0; j < obstacles.length; j++) {
          if (insideRect(obstacles[j], x, y, PAD)) { bad = true; break; }
        }
        if (!bad) navNodes.push({ x: x, y: y });
      }
    }
    navEdges = navNodes.map(() => []);
    for (let i = 0; i < navNodes.length; i++) {
      for (let j = i + 1; j < navNodes.length; j++) {
        const a = navNodes[i], b = navNodes[j];
        if (!visible(a.x, a.y, b.x, b.y)) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        navEdges[i].push({ j: j, cost: d });
        navEdges[j].push({ j: i, cost: d });
      }
    }
    navStamp++;
  }

  function findPath(sx, sy, tx, ty) {
    if (visible(sx, sy, tx, ty)) return [];
    const N = navNodes.length;
    if (!N) return null;

    const startVis = [], goalVis = [];
    for (let i = 0; i < N; i++) {
      if (visible(sx, sy, navNodes[i].x, navNodes[i].y)) startVis.push(i);
      if (visible(tx, ty, navNodes[i].x, navNodes[i].y)) goalVis.push(i);
    }
    if (!startVis.length || !goalVis.length) return null;

    const dist = new Array(N).fill(Infinity);
    const prev = new Array(N).fill(-1);
    const done = new Array(N).fill(false);
    for (let i = 0; i < startVis.length; i++) {
      const n = navNodes[startVis[i]];
      dist[startVis[i]] = Math.hypot(n.x - sx, n.y - sy);
    }
    for (;;) {
      let u = -1, bd = Infinity;
      for (let i = 0; i < N; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = true;
      const es = navEdges[u];
      for (let e = 0; e < es.length; e++) {
        const nd = dist[u] + es[e].cost;
        if (nd < dist[es[e].j]) { dist[es[e].j] = nd; prev[es[e].j] = u; }
      }
    }

    let end = -1, bestTotal = Infinity;
    for (let i = 0; i < goalVis.length; i++) {
      const k = goalVis[i], n = navNodes[k];
      const total = dist[k] + Math.hypot(tx - n.x, ty - n.y);
      if (total < bestTotal) { bestTotal = total; end = k; }
    }
    if (end < 0 || !isFinite(dist[end])) return null;

    const path = [];
    for (let i = end; i >= 0; i = prev[i]) path.unshift({ x: navNodes[i].x, y: navNodes[i].y });
    return path;
  }

  function steerTo(c, tx, ty, dt) {
    c.pathTimer -= dt;
    const stale = !c.pathGoal || c.pathStamp !== navStamp || c.pathTimer <= 0 ||
      Math.hypot(c.pathGoal.x - tx, c.pathGoal.y - ty) > 90;
    if (stale) {
      c.path = findPath(c.x, c.y, tx, ty);
      c.pathGoal = { x: tx, y: ty };
      c.pathStamp = navStamp;
      c.pathTimer = 0.4;
    }
    if (!c.path || !c.path.length) return null;
    while (c.path.length && Math.hypot(c.path[0].x - c.x, c.path[0].y - c.y) < 22) c.path.shift();
    return c.path.length ? c.path[0] : null;
  }

  function pickTarget(c) {
    const w = pool();
    for (let i = 0; i < 7; i++) {
      const p = freePoint();
      if (p && !(w && i < 6 && w.sea(p.x, p.y))) { c.tx = p.x; c.ty = p.y; return true; }
    }
    c.tx = Math.random() < 0.5 ? rand(20, 60) : rand(Math.max(60, W - 60), Math.max(70, W - 20));
    c.ty = rand(floorTop() + 20, Math.max(floorTop() + 40, H - 30));
    return false;
  }

  const CHEW_GAP = PAD + 10;
  function pickChewSpot(c) {
    if (!chewables.length) return false;
    let o = chewables[0], bestD = Infinity;
    for (let i = 0; i < chewables.length; i++) {
      const b = chewables[i];
      const cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2;
      const d = Math.hypot(cx - c.x, cy - c.y);
      if (d < bestD) { bestD = d; o = b; }
    }
    const side = randInt(0, 3);
    if (side === 0) { c.tx = rand(o.l + 20, o.r - 20); c.ty = o.t - CHEW_GAP; }
    else if (side === 1) { c.tx = rand(o.l + 20, o.r - 20); c.ty = o.b + CHEW_GAP; }
    else if (side === 2) { c.tx = o.l - CHEW_GAP; c.ty = rand(o.t + 20, o.b - 20); }
    else { c.tx = o.r + CHEW_GAP; c.ty = rand(o.t + 20, o.b - 20); }
    c.ty = clamp(c.ty, floorTop() + 10, Math.max(floorTop() + 20, H - 30));
    c.tx = clamp(c.tx, 30, Math.max(40, W - 30));
    c.chewCard = o;
    return true;
  }

  function shakeCard(box, x, y) {
    if (!box || !box.el) return;
    box.el.classList.add("critter-chewed");
    setTimeout(() => box.el.classList.remove("critter-chewed"), 340);
    spawnPuff(x, y, TEX_CHIP, 3, { size: 9, max: 0.6 });
  }

  const mouse = { x: -9999, y: -9999, px: -9999, py: -9999, speed: 0, inside: false };

  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.inside = true;
  }, { passive: true });
  document.addEventListener("mouseleave", () => { mouse.inside = false; mouse.x = mouse.y = -9999; });
  window.addEventListener("touchmove", (e) => {
    if (!e.touches[0]) return;
    mouse.x = e.touches[0].clientX; mouse.y = e.touches[0].clientY; mouse.inside = true;
  }, { passive: true });

  function critterAt(px, py) {
    let best = null, near = 1;
    for (let i = critters.length - 1; i >= 0; i--) {
      const c = critters[i];
      const cy = c.y - c.parts.height * 0.45 * c.size * (1 - (c.hug || 0)) - (c.hop + c.parts.float) * liftOf(c);
      const r = Math.max(22, c.parts.height * 0.5 * c.size);
      const dx = (px - c.x) / 1.4, dy = py - cy, d = (dx * dx + dy * dy) / (r * r);
      if (d < near) { near = d; best = c; }
    }
    return best;
  }

  function propAt(px, py) {
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      const r = p.def.shadow * PROP_SIZE + 8;
      const dx = px - p.x, dy = py - (p.y - r * 0.5);
      if (dx * dx + dy * dy < r * r) return p;
    }
    return null;
  }

  function grabAt(px, py) {
    const p = propAt(px, py);
    if (p) return { kind: "prop", prop: p };
    const c = critterAt(px, py);
    if (c) return { kind: "critter", critter: c };
    return null;
  }

  const drag = { active: false, moved: false, target: null, sx: 0, sy: 0, vx: 0, vy: 0, t: 0, lx: 0, ly: 0 };
  let overDock = false;

  function dockHit(px, py) {
    if (!dockEl) return false;
    const r = (dockEl.classList.contains("is-carrying") && W <= 900 ? dockEl.lastElementChild : dockEl).getBoundingClientRect();
    return px >= r.left - 12 && px <= r.right + 12 && py >= r.top - 12 && py <= r.bottom + 12;
  }

  function updatePointerCapture() {
    const want = (drag.active || (mouse.inside && grabAt(mouse.x, mouse.y))) ? "auto" : "none";
    if (canvas.style.pointerEvents !== want) canvas.style.pointerEvents = want;
    canvas.style.cursor = drag.active ? "grabbing" : (want === "auto" ? "grab" : "");
  }

  const gravity = () => 2500 * clamp(H / 900, 0.7, 1.7);
  const midFloor = () => floorTop() + (H - floorTop()) * 0.45;
  const propPx = (y) => depthAt(y) * PROP_SIZE * COS_TILT;
  const reach = (feet, tall) => Math.sqrt(2 * gravity() * Math.max(30, feet - tall * 0.8));
  const wrapTurn = (a) => a - Math.round(a / 6.28318) * 6.28318;

  function beginDrag(e) {
    const hit = grabAt(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    drag.active = true;
    drag.moved = false;
    drag.target = hit;
    drag.sx = drag.lx = e.clientX; drag.sy = drag.ly = e.clientY;
    drag.vx = drag.vy = 0; drag.t = performance.now();
    if (hit.kind === "prop") {
      const p = hit.prop;
      p.home = p.y; p.from = [p.x, p.y]; p.held = true; p.x = e.clientX; p.y = e.clientY;
    } else {
      const c = hit.critter, feet = c.fly ? c.y - c.air : c.y - c.hop * liftOf(c);
      c.perchWas = c.perch;
      c.from = { x: c.x, y: c.y };
      c.home = c.perch || c.leap ? midFloor() : c.y;
      c.grip = feet - e.clientY; c.gripX = c.x - e.clientX;
      if (!c.fly) { c.ang = c.turn || 0; c.av = 0; }
      c.turn = 0; c.fly = 0; c.hop = 0; c.hopV = 0; c.handX = e.clientX; c.handV = 0; c.holdT = 0; c.shook = 0; c.sway = c.swayV = 0;
      c.held = true; c.vx = 0; c.vy = 0; c.x = e.clientX; c.y = e.clientY;
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {  }
  }

  function moveDrag(e) {
    if (!drag.active) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    const nowT = performance.now(), span = Math.max(8, nowT - drag.t) / 1000;
    drag.vx += ((e.clientX - drag.lx) / span - drag.vx) * 0.45;
    drag.vy += ((e.clientY - drag.ly) / span - drag.vy) * 0.45;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.t = nowT;
    const t = drag.target;
    if (t.kind === "prop") { t.prop.x = e.clientX; t.prop.y = e.clientY; }
    else { t.critter.x = e.clientX; t.critter.y = e.clientY; }

    const on = dockHit(e.clientX, e.clientY);
    if (on !== overDock) {
      overDock = on;
      if (dockEl) dockEl.classList.toggle("is-bin", on);
    }
  }

  function endDrag(e) {
    if (!drag.active) return;
    const t = drag.target;
    const px = e ? e.clientX : mouse.x, py = e ? e.clientY : mouse.y;
    drag.active = false;
    drag.target = null;
    if (dockEl) dockEl.classList.remove("is-bin");
    const wasOverDock = overDock;
    overDock = false;

    if (t.kind === "prop") {
      const p = t.prop;
      p.held = false;
      if (drag.moved && wasOverDock) {
        spawnPuff(p.x, p.y, TEX_STAR, 4, { size: 12 });
        removeProp(p);
        return;
      }
      if (!drag.moved) {
        p.x = p.from[0]; p.y = p.from[1];
        if (p.kind === "toy") { p.vx = rand(-220, 220); p.vy = rand(-220, 220); }
      } else {
        const fresh = performance.now() - drag.t < 90, k = propPx(p.home), feet = p.y + p.def.shadow * 0.8 * k;
        p.y = clamp(Math.max(p.home, feet), floorTop() + 8, H - 24);
        p.x = clamp(p.x, 26, W - 26);
        p.drop = Math.max(0.01, (p.y - feet) / k);
        p.vx = fresh ? clamp(drag.vx, -1300, 1300) * (p.kind === "toy" ? 1 : 0.7) : 0; p.vy = 0;
        p.fall = fresh ? -clamp(-drag.vy, -1200, reach(feet, 40)) / k : 0;
      }
      spawnPuff(p.x, p.y, TEX_STAR, 2, { size: 9 });
      return;
    }

    const c = t.critter;
    c.held = false;
    if (drag.moved && wasOverDock) {
      spawnPuff(c.x, c.y - c.parts.height * 0.4, TEX_STAR, 5, { size: 13 });
      despawn(c);
      return;
    }
    if (!drag.moved) {
      const p = c.perchWas && perchById(c.perchWas.id);
      c.x = c.from.x; c.y = c.from.y; c.ang = 0;
      if (p) { settle(c, p, c.perchWas.u * p.len); c.mood = MOOD_PET; spawnPuff(c.x, c.y - c.parts.height * 0.75, TEX_HEART, 4, { size: 16 }); return; }
    }
    const lift = liftOf(c), mid = c.parts.height * c.size * 0.42 * COS_TILT + c.parts.float * lift;
    const feet = drag.moved ? c.y + c.grip - (c.grip - mid) * (1 - Math.cos(c.ang)) : c.y;
    if (drag.moved) c.x += c.gripX + Math.sin(c.ang) * (c.grip - mid);
    if (drag.moved && Math.abs(drag.vx) < 260 && Math.abs(drag.vy) < 420) {
      let near = null;
      perches.forEach((p) => {
        const on = dropOnto(p, c.x);
        if (on && on.y - feet > -34 && on.y - feet < 26 && (!near || Math.abs(on.y - feet) < near.gap)) near = { p: p, d: on.d, gap: Math.abs(on.y - feet) };
      });
      if (near) { c.turn = wrapTurn(c.ang); settle(c, near.p, near.d); return; }
    }
    c.path = null; c.pathGoal = null;
    if (drag.moved) {
      const fresh = performance.now() - drag.t < 90;
      const tossX = fresh ? clamp(drag.vx, -1800, 1800) : 0, tossY = fresh ? clamp(-drag.vy, -1500, reach(feet, c.parts.height * c.size)) : 0;
      c.y = clamp(Math.max(c.home, feet), floorTop() + 10, H - 16);
      c.air = Math.max(0, c.y - feet); c.vUp = tossY; c.vx = tossX; c.vy = 0; c.fly = 1; c.skips = 0;
      c.av = clamp(c.av * 0.7 - tossX * 0.0062, -13, 13);
      c.state = "idle"; c.timer = rand(0.6, 1.2);
    } else {
      c.mood = 1.2;
      if (c.romp) endRomp(c);
      startTrick(c, pickOne(tricksOf(c)), { hearts: true });
      spawnPuff(c.x, c.y - c.parts.height * 0.75, TEX_HEART, 4, { size: 16 });
    }
    void px; void py;
  }

  canvas.addEventListener("pointerdown", beginDrag);
  canvas.addEventListener("pointermove", moveDrag, { passive: true });
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", () => endDrag(null));

  let running = true;
  let last = performance.now();
  let rafId = null;

  refreshObstacles();

  function step(now) {
    rafId = requestAnimationFrame(step);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    if (!running) { renderer.render(scene, camera); return; }

    const mdx = mouse.x - mouse.px, mdy = mouse.y - mouse.py;
    mouse.speed = Math.sqrt(mdx * mdx + mdy * mdy) / dt;
    mouse.px = mouse.x; mouse.py = mouse.y;

    obstacleTimer -= dt;
    if (obstacleTimer <= 0) { refreshObstacles(); obstacleTimer = 0.4; }

    carryAll();
    readPerches();
    updateProps(dt);
    critters.filter((c) => c.romp && c.romp.a === c).forEach((c) => rompStep(c.romp, dt));
    for (let i = 0; i < critters.length; i++) updateCritter(critters[i], dt);
    for (let i = critters.length - 1; i >= 0; i--) if (critters[i].gone && !critters[i].held) { despawn(critters[i]); toast(T().lost); }
    keepApart(dt);
    stackUp();
    updatePetals(dt);
    updatePuffs(dt);
    updatePointerCapture();

    renderer.render(scene, camera);
  }

  const roam = () => { const s = stage(); return s ? s.roam() : { l: 12, r: W - 12, b: H - 12 }; };
  function spread(c) {
    const p = c.parts, k = c.size * SIZE, h = p.yaw.rotation.y, sn = Math.abs(Math.sin(h)), cs = Math.abs(Math.cos(h));
    const w = p.foot[0] * k * 1.08, l = p.foot[1] * k * 1.30;
    return { x: Math.hypot(w * cs, l * sn) * 0.94, y: Math.hypot(w * sn, l * cs) * SIN_TILT * 0.9 + p.height * c.size * 0.17 };
  }
  function keepApart(dt) {
    const list = critters.filter((c) => !c.held && !c.fly && !c.leap && !c.gone && !c.swim && !c.swing), pen = roam(), top = floorTop(), step = Math.min(1, dt * 9);
    list.forEach((c) => { c.span = spread(c); });
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (!a.perch !== !b.perch || (a.romp && a.romp === b.romp && a.romp.s !== "run") || a.over || b.over) continue;
        if (a.perch) {
          const gap = (a.span.x + b.span.x) * 1.2, far = Math.hypot(a.x - b.x, a.y - b.y);
          if (far >= gap) continue;
          const pa = perchById(a.perch.id), pb = perchById(b.perch.id);
          if (!pa || !pb) continue;
          const da = a.perch.u * pa.len, db = b.perch.u * pb.len, low = da < db ? a : b, high = low === a ? b : a, pl = low === a ? pa : pb, ph = low === a ? pb : pa;
          const move = (gap - far) * step * 0.5, up = Math.min(ph.reach, Math.max(da, db) + move);
          if (ph.kind === "tree") high.perch.u = up / ph.len;
          const down = Math.min(da, db) - move;
          if (down < 4) { if (low.state === "climb" && low.perch.u * pl.len < 30) low.perch.u = 0; else jumpDown(low); } else { low.perch.u = down / pl.len; if (low.perch.goal * pl.len > down) low.perch.goal = Math.max(4, down) / pl.len; }
          continue;
        }
        const rx = a.span.x + b.span.x, ry = a.span.y + b.span.y;
        let dx = (b.x - a.x) / rx, dy = (b.y - a.y) / ry, d = Math.hypot(dx, dy);
        if (d >= 1) continue;
        if (d < 0.02) { const t = (i * 2.4 + j) % 6.28; dx = Math.cos(t) * 0.02; dy = Math.sin(t) * 0.02; d = 0.02; }
        const k = (1 - d) / d * step * 0.5, mx = dx * rx * k, my = dy * ry * k;
        const calm = (c) => c.state === "sleep" || c.state === "trick" ? 0.4 : c.romp ? 0.25 : 1, ha = calm(a), hb = calm(b), sum = 2 / (ha + hb);
        a.x -= mx * ha * sum; a.y -= my * ha * sum; b.x += mx * hb * sum; b.y += my * hb * sum;
        [a, b].forEach((c, q) => {
          const nx = q ? dx / d : -dx / d, ny = q ? dy / d : -dy / d, into = c.vx * nx + c.vy * ny;
          if (into < 0) { c.vx -= nx * into * 0.8; c.vy -= ny * into * 0.8; }
          c.x = clamp(c.x, pen.l, Math.max(pen.l + 20, pen.r)); c.y = clamp(c.y, top, Math.max(top + 10, pen.b));
        });
      }
    }
  }
  function stackUp() {
    const low = critters.filter((c) => !c.held && !c.fly && !c.perch && !c.leap && !c.swing).map((c) => ({ y: c.y, at: c.parts.root.position }))
      .concat(props.filter((p) => !p.held).map((p) => ({ y: p.y + 0.5, at: p.mesh.position }))).sort((a, b) => a.y - b.y);
    low.forEach((q, i) => { q.at.z = 200 + i * 120; });
    critters.filter((c) => c.perch || c.leap).sort((a, b) => a.y - b.y).forEach((c, i) => { c.parts.root.position.z = 9000 + i * 40; });
  }
  const pool = () => { const s = stage(); return s && s.pond ? s.pond : null; };
  const SPLASH = spriteTexture((g) => {
    const q = g.createRadialGradient(27, 23, 1, 32, 32, 26);
    q.addColorStop(0, "rgba(255,255,255,.98)"); q.addColorStop(0.45, "rgba(196,226,245,.75)"); q.addColorStop(0.86, "rgba(150,200,232,.55)"); q.addColorStop(1, "rgba(150,200,232,0)");
    g.fillStyle = q; g.beginPath(); g.arc(32, 32, 26, 0, 6.3); g.fill();
  });
  function splash(x, y, n, up) {
    if (REDUCED_MOTION) return;
    for (let i = 0; i < n; i++) spawnPuff(x + rand(-14, 14), y - rand(0, 6), SPLASH, 1, { size: rand(2.5, 6), max: rand(0.35, 0.7), vx: rand(-80, 80), vy: rand(40, up || 130) });
  }
  const airy = (c) => c.spec.gait === "float" || c.spec.gait === "flutter";
  function floats(c) { return c.spec.gait === "flutter"; }
  function wantSwim(c) {
    const w = pool();
    if (!w || floats(c) || critters.filter((o) => o.swim || o.state === "goSwim").length >= Math.max(3, Math.ceil(critters.length * 0.4))) return false;
    for (let i = 0; i < 30; i++) {
      const q = w.some();
      if (!q) return false;
      const at = w.px(q[0], q[1]);
      if (at[0] < 40 || at[0] > W - 40 || at[1] > H - 30 || at[1] < 60 || insideDock(at[0], at[1])) continue;
      const y = clamp(at[1] + 30, floorTop() + 8, H - 24);
      if (Math.abs(y - at[1]) > 230) continue;
      const free = nudgeOutOfCards(clamp(at[0] + rand(-30, 60), 36, W - 36), y);
      c.tx = free.x; c.ty = free.y; c.dive = q;
      c.state = "goSwim"; c.timer = 10;
      return true;
    }
    return false;
  }
  function insideDock(x, y) {
    if (!dockEl) return false;
    const r = dockEl.getBoundingClientRect();
    return x > r.left - 10 && x < r.right + 10 && y > r.top - 10;
  }
  function plunge(c, to) {
    c.swim = { x: to[0], z: to[1], tx: to[0], tz: to[1], left: rand(9, 18), wait: 0, wake: 0, jump: { x: c.x, y: c.y, t: 0, time: 0.62, out: false } };
    c.perch = c.leap = c.prep = c.act = null; c.over = 0; c.arc = null; c.target = null; c.chewCard = null; c.path = null; c.pathGoal = null; c.state = "swim"; c.hop = 0; c.hopV = 0;
    if (c.romp) endRomp(c);
  }
  function wadeIn(c, hard) {
    const w = pool(), g = w && w.find(c.x, c.y);
    if (!g) return false;
    plunge(c, g);
    c.swim.jump = null;
    w.drop(g[0], g[1], hard ? 1.6 : 0.9);
    splash(c.x, c.y, hard ? 14 : 5, hard ? 230 : 110);
    return true;
  }
  function leaveWater(c) {
    const w = pool(), m = c.swim, at = w ? w.px(m.x, m.z) : [c.x, c.y];
    let best = null;
    for (let i = 0; i < 26; i++) {
      const x = clamp(at[0] + rand(-190, 190), 34, W - 34), y = clamp(at[1] + rand(-20, 170), floorTop() + 12, H - 22);
      if ((w && w.depth(x, y) > -0.35) || insideDock(x, y)) continue;
      const free = nudgeOutOfCards(x, y), d = Math.hypot(free.x - at[0], free.y - at[1]);
      if (!best || d < best.d) best = { x: free.x, y: free.y, d: d };
    }
    if (!best) { m.left = 3; return; }
    m.jump = { x: at[0], y: at[1], tx: best.x, ty: best.y, t: 0, time: clamp(best.d / 260, 0.5, 0.9), out: true };
    if (w) w.drop(m.x, m.z, 1);
    splash(at[0], at[1], 7, 150);
  }
  function swimStep(c, dt) {
    const w = pool(), m = c.swim;
    if (!w) { c.swim = null; c.state = "wander"; c.y = clamp(c.y, floorTop() + 10, H - 20); pickTarget(c); return; }
    const at = w.px(m.x, m.z), wasX = c.x, wasY = c.y;
    if (m.jump) {
      const j = m.jump, tx = j.out ? j.tx : at[0], ty = j.out ? j.ty : at[1];
      j.t = Math.min(1, j.t + dt / j.time);
      c.x = j.x + (tx - j.x) * j.t; c.y = j.y + (ty - j.y) * j.t;
      c.rise = Math.sin(j.t * Math.PI) * (j.out ? 34 : 56);
      c.vx = (tx - j.x) / j.time; c.vy = (ty - j.y) / j.time;
      if (j.t < 1) return;
      c.rise = 0; m.jump = null;
      if (j.out) {
        c.swim = null; c.swimCool = rand(16, 34); c.vx = c.vy = 0; c.sqv = 2;
        startTrick(c, "shake", { wet: true }); c.lastX = c.x; c.lastY = c.y; c.stuckTimer = 0;
      } else { w.drop(m.x, m.z, 1.5); splash(c.x, c.y, 12, 210); c.sqv = 3; }
      return;
    }
    c.state = "swim"; m.left -= dt; m.wait -= dt; m.wake -= dt;
    const food = props.filter((p) => p.kind === "food").map((p) => ({ p: p, g: w.find(p.x, p.y) })).find((q) => q.g && w.well(q.g[0], q.g[1]) > 0.1);
    if (food) { m.tx = food.g[0]; m.tz = food.g[1]; m.wait = 0.4; m.left = Math.max(m.left, 1);
      if (Math.hypot(m.x - m.tx, m.z - m.tz) < 0.75) { c.biteTimer -= dt; if (c.biteTimer <= 0) { c.biteTimer = 0.45; food.p.bites -= 1; c.mood = Math.max(c.mood, MOOD_EAT); spawnPuff(food.p.x, food.p.y - 10, TEX_HEART, 2, { size: 13 }); } }
    } else if (m.wait <= 0) {
      for (let i = 0; i < 30; i++) { const q = w.some(); if (!q) break; if ((q[0] > 0) !== (m.x > 0)) continue; const p = w.px(q[0], q[1]); if (p[0] < 30 || p[0] > W - 30 || p[1] > H - 24 || insideDock(p[0], p[1])) continue; m.tx = q[0]; m.tz = q[1]; break; }
      m.wait = rand(2.2, 5);
    }
    if (m.left <= 0 && !food && !m.game) { leaveWater(c); return; }
    m.fun = (m.fun == null ? rand(2, 5) : m.fun) - dt;
    if (!m.game && !food && m.fun <= 0) {
      m.fun = rand(6, 13);
      const pal = critters.find((o) => o !== c && o.swim && !o.swim.jump && !o.swim.game && Math.hypot(o.swim.x - m.x, o.swim.z - m.z) < 2.6), own = POOL_GAMES[c.spec.id];
      if (pal && Math.random() < 0.65) [[c, pal], [pal, c]].forEach((q) => { q[0].swim.game = { k: "splash", t: 0, len: 3.2, who: q[1] }; q[0].swim.fun = rand(8, 16); });
      else if (own) { const k = pickOne(own.split(" ")); m.game = { k: k, t: 0, len: { back: rand(4.5, 7), dive: 2.0, dabble: 2.8, spout: 2.6 }[k] }; }
    }
    const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz), v = d < 0.15 || (m.game && m.game.k !== "back" && m.game.k !== "dive") ? 0 : (m.game && m.game.k === "back" ? 0.35 : 1) * (0.55 + 0.35 * Math.sin(c.born * 0.7)) * clamp(c.speed / 60, 0.7, 1.4);
    m.vx = (m.vx || 0) + ((d ? dx / d : 0) * v - (m.vx || 0)) * Math.min(1, dt * 1.8);
    m.vz = (m.vz || 0) + ((d ? dz / d : 0) * v - (m.vz || 0)) * Math.min(1, dt * 1.8);
    critters.forEach((o) => {
      if (o === c || !o.swim || o.swim.jump) return;
      const ex = m.x - o.swim.x, ez = m.z - o.swim.z, e = Math.hypot(ex, ez) || 0.01, near = 1.15;
      if (e < near) { m.vx += (ex / e) * (near - e) * dt * 9; m.vz += (ez / e) * (near - e) * dt * 9; }
    });
    const here = w.well(m.x, m.z);
    if (here < 0.62) { const e = 0.06, gx = w.well(m.x + e, m.z) - w.well(m.x - e, m.z), gz = w.well(m.x, m.z + e) - w.well(m.x, m.z - e), l = Math.hypot(gx, gz) || 1, k = (0.62 - here) * dt * 7; m.vx += (gx / l) * k; m.vz += (gz / l) * k; }
    const nx = m.x + m.vx * dt, nz = m.z + m.vz * dt;
    if (w.well(nx, nz) > Math.min(0.42, here - 0.002)) { m.x = nx; m.z = nz; } else { m.vx *= -0.3; m.vz *= -0.3; m.wait = 0; }
    const now = w.px(m.x, m.z);
    c.x = now[0]; c.y = now[1];
    c.vx = (c.x - wasX) / Math.max(dt, 0.004); c.vy = (c.y - wasY) / Math.max(dt, 0.004);
    if (Math.abs(c.vx) > 400 || Math.abs(c.vy) > 400) c.vx = c.vy = 0;
    if (m.wake <= 0 && !(m.game && m.game.k === "dive" && bell(m.game.t, 2, 0.5, 0.45) > 0.6)) { m.wake = rand(0.45, 0.75); w.drop(m.x, m.z, 0.30 + Math.min(0.5, Math.hypot(m.vx, m.vz) * 0.5)); if (Math.random() < 0.25) splash(c.x, c.y, 2, 80); }
  }

  function tips() { const s = stage(); return s && s.swings ? s.swings().filter((q) => q.x > 50 && q.x < W - 50 && q.y > 70 && !critters.some((o) => o.swing && o.swing.id === q.id)) : []; }
  function wantSwing(c, reach) {
    if (airy(c) || critters.filter((o) => o.swing || o.state === "goSwing").length >= clamp(Math.round(critters.length * 0.15), 1, 2)) return false;
    const base = c.perch ? c.y : floorTop();
    const near = tips().filter((q) => (c.perch ? Math.hypot(q.x - c.x, q.y - c.y) < reach : base - q.y < reach && base - q.y > 20));
    if (!near.length) return false;
    const q = pickOne(near);
    if (c.perch) { hopOn(c, q.id); return true; }
    const free = nudgeOutOfCards(clamp(q.x + rand(-50, 50), 40, W - 40), floorTop() + rand(14, 40));
    c.tx = free.x; c.ty = free.y; c.swingTo = q.id; c.state = "goSwing"; c.timer = 10;
    return true;
  }
  function hopOn(c, id) {
    const on = stage() && stage().swing(id);
    c.swing = { id: id, way: on && c.x < on.x ? -1 : 1, t: 0, left: rand(5, 8), mode: pickOne(["kick", "one", "chin", "calm"]), x: c.x, y: c.y, time: 0.62, on: false };
    c.perch = c.leap = c.prep = c.act = null; c.over = 0; c.arc = null; c.hug = 0; c.target = null; c.chewCard = null; c.path = null; c.pathGoal = null; c.state = "swing"; c.hop = 0; c.hopV = 0; c.slope = 0; c.turn = 0; c.fly = 0; c.ang = 0; c.av = 0;
    if (c.romp) endRomp(c);
  }
  function letGo(c, q) {
    const v = q ? q.va * q.reach * 0.55 : 0, y = c.y;
    c.swing = null; c.swingCool = rand(24, 50);
    c.perch = { id: "none", u: 0, goal: 0 };
    jumpDown(c, clamp(v, -420, 420) || undefined);
    c.y = Math.max(c.y, y); c.skip = null; c.vUp = 90; c.freed = c.born;
  }
  function swingStep(c, dt) {
    const s = stage(), g = c.swing, q = s && s.swing(g.id);
    if (!q) { letGo(c, null); return; }
    const p = c.parts, geo = p.geo, unit = liftOf(c), grip = (geo.quad ? (geo.tall ? geo.ll * 2.6 : (geo.zb - geo.zf) * 0.62) : geo.head.y * 0.95) * unit + p.float * unit, off = (geo.quad ? (geo.tall ? geo.w * 0.9 : -geo.ll * 0.55) : geo.reach * 0.62) * unit * g.way;
    c.size += ((s.perches().find((r) => r.kind !== "panel") || { size: 1 }).size - c.size) * Math.min(1, dt * 6);
    c.mood = Math.max(0, c.mood - dt * MOOD_DECAY);
    if (!g.on) {
      g.t = Math.min(1, g.t + dt / g.time);
      const e = g.t, tx = q.x + off, ty = q.y + grip, wx = c.x;
      c.x = g.x + (tx - g.x) * e; c.y = g.y + (ty - g.y) * e - Math.sin(e * Math.PI) * 34;
      c.vx = (c.x - wx) / Math.max(dt, 0.004);
      c.heading = angleLerp(c.heading, g.way * 1.5708, Math.min(1, dt * 9));
      if (g.t >= 1) { g.on = true; s.push(g.id, clamp((tx - g.x) * 0.9, -160, 160)); c.sqv = 2.4; spawnPuff(q.x, q.y, TEX_PETAL, 3, { size: 12, max: 0.8 }); c.mood = Math.max(c.mood, MOOD_PLAY); }
    } else {
      g.left -= dt;
      const ease = clamp(g.left / 1.2, 0, 1);
      s.push(g.id, (q.va / (Math.abs(q.va) + 0.5)) * (Math.abs(q.a) < (g.mode === "kick" ? 0.40 : 0.24) ? 2.0 : 0.4) * ease);
      c.x = q.x + off; c.y = q.y + grip;
      if (Math.random() < dt * 0.35) spawnPuff(c.x, c.y - grip * 0.6, Math.random() < 0.5 ? TEX_HEART : TEX_STAR, 1, { size: 12 });
      const goal = q.a * 1.1 + clamp(q.va * 0.07, -0.25, 0.25);
      c.av += ((goal - c.ang) * 26 - c.av * 5.2) * dt; c.ang += c.av * dt;
      c.heading = angleLerp(c.heading, g.way * 1.5708 + clamp(q.a * 0.5, -0.3, 0.3), Math.min(1, dt * 2.5));
      if (g.left <= 0) { letGo(c, q); return; }
    }
    p.root.position.set(c.x, -c.y, 10200);
    const T = stance(), t = c.born, lag = clamp(q.va * 0.14, -0.55, 0.55), hold = g.on ? 1 : ss(g.t * 1.4), age = g.age || 0, one = g.on && g.mode === "one" ? bell(age - 1.0, 2.6, 0.4, 0.4) : 0, chin = g.on && g.mode === "chin" ? ss(Math.sin(age * 2.0) * 1.5) : 0, w = g.way;
    if (g.on) g.age = age + dt;
    if (geo.quad && !geo.tall) {
      T.pit = 1.38 * hold; T.pz = geo.zb; T.hx = -1.02 * hold; T.arm = 1 + 0.15 * hold;
      T.f0 = 0.22 + beat(t, 0.2) * 0.05; T.f1 = 0.10; T.f2 = -0.30 + w * lag * 0.7 + beat(t, 0.4) * 0.12; T.f3 = -0.55 + w * lag * 0.7 + beat(t + 0.7, 0.4) * 0.12; T.k2 = 0.35; T.k3 = 0.35;
      if (g.mode === "kick") { T.f2 += beat(t, 0.9) * 0.42; T.f3 -= beat(t, 0.9) * 0.42; }
      T.f0 += 1.1 * one; T.f2 -= 0.5 * one; T.lift += chin * 5; T.f0 -= chin * 0.2; T.f1 -= chin * 0.2;
    } else if (geo.quad) {
      T.pit = 0.16 * hold; T.pz = geo.zb; T.arm = 1 + 0.35 * hold; T.f0 = 0.30 + 0.6 * one; T.f1 = 0.20; T.f2 = 0.35 + w * lag * 0.7 + beat(t, 0.5) * 0.2; T.f3 = 0.25 + w * lag * 0.7 - beat(t, 0.5) * 0.2; T.lift += chin * 4;
    } else { T.pit = 0.20 * hold; T.f0 = -0.25 + beat(t, 0.9) * 0.3 + lag; T.f1 = -0.25 - beat(t, 0.9) * 0.3 + lag; T.wing = 0.40 + beat(t, 1.5) * 0.45; T.claw0 = T.claw1 = 0.5; }
    T.lean = lag * 0.30 - w * 0.30 * one; T.hy += w * (0.75 + beat(t, 0.16) * 0.30) * geo.neck * (geo.quad ? 1 : 0.25); T.hz -= w * 0.10; T.tx = 0.45; T.ty = lag * 1.4 + beat(t, 0.45) * 0.25; T.curl = -0.3 + lag * 0.5; T.ear = -Math.abs(lag) * 0.4;
    if (one) T.hz -= w * 0.15 * one;
    hangPose(c, dt, 0, grip, T);
    p.shadow.material.opacity = 0;
  }

  const reachOf = (c) => 22 + (c.span ? c.span.x * 0.95 : 12);
  function carryAll() {
    const s = stage(), to = s && s.carry();
    if (!to) return;
    const move = (o, a, b) => { const q = to(o[a], o[b]); o[a] = q[0]; o[b] = q[1]; };
    critters.forEach((c) => {
      c.size *= to.k; c.path = null; c.pathGoal = null;
      if (c.held) { c.home = to(c.x, c.home)[1]; c.grip *= to.k; return; }
      if (c.leap) move(c.leap, "x", "y");
      if (c.perch || c.leap) return;
      move(c, "x", "y"); move(c, "tx", "ty");
      c.lastX = c.x; c.lastY = c.y; c.air *= to.k;
    });
    props.forEach((p) => { if (p.held) p.home = to(p.x, p.home)[1]; else move(p, "x", "y"); });
  }

  let perches = [];
  const perchById = (id) => perches.find((p) => p.id === id) || null;
  const liftOf = (c) => c.spec.scale * SIZE * c.size * COS_TILT;

  function readPerches() {
    const s = stage();
    perches = s ? s.perches() : [];
    perches.forEach((p) => {
      p.at = [0];
      for (let i = 1; i < p.pts.length; i++) p.at.push(p.at[i - 1] + Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]));
      p.len = p.at[p.at.length - 1];
      p.start = p.from ? p.at[p.from] : 0;
      p.reach = p.len;
      for (let i = p.from || 0; i < p.pts.length; i++) {
        if (p.pts[i][0] < 30 || p.pts[i][0] > W - 30 || p.pts[i][1] < 24) { p.reach = p.at[Math.max(0, i - 1)]; break; }
      }
    });
  }

  function pointOn(p, d) {
    const v = clamp(d, 0, p.len);
    let i = 1;
    while (i < p.pts.length - 1 && p.at[i] < v) i++;
    const a = p.pts[i - 1], b = p.pts[i], t = (v - p.at[i - 1]) / Math.max(1e-3, p.at[i] - p.at[i - 1]);
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, s = dx < 0 ? -1 : 1;
    const r = (a[2] + (b[2] - a[2]) * t) * 0.8, nx = (dy / l) * s, ny = (-dx / l) * s;
    return { x: a[0] + dx * t + nx * r, y: a[1] + dy * t + ny * r, nx: nx * r, ny: ny * r, slope: Math.atan2(-dy * s, dx * s), dir: s };
  }

  function dropOnto(p, x) {
    for (let i = 1; i < p.pts.length; i++) {
      const a = p.pts[i - 1], b = p.pts[i];
      if ((a[0] - x) * (b[0] - x) > 0) continue;
      const t = clamp((x - a[0]) / (b[0] - a[0] || 1), 0, 1);
      const d = p.at[i - 1] + (p.at[i] - p.at[i - 1]) * t;
      if (d < p.start - 1 || d > p.reach) continue;
      return { d: d, y: pointOn(p, d).y };
    }
    return null;
  }

  function settle(c, p, d) {
    c.perch = { id: p.id, u: d / p.len, goal: d / p.len };
    c.fly = 0; c.hop = 0; c.hopV = 0; c.leap = null; c.skip = null;
    c.target = null; c.chewCard = null; c.path = null; c.pathGoal = null;
    if (c.romp) endRomp(c);
    c.state = "idle"; c.timer = rand(1.6, 3.4); c.prep = c.act = null; c.over = 0; c.arc = null; c.rest = pickOne(["sit", "sit", "drape"]); c.holdT = 0; c.shook = 0;
    const at = pointOn(p, d), s = stage();
    c.x = at.x; c.y = at.y;
    if (s) s.press(p, 0, true, c.x, c.y);
    spawnPuff(c.x, c.y, p.kind === "tree" ? TEX_PETAL : TEX_DUST, 2, { size: 13, max: 0.7, vy: 10 });
  }

  function leapTo(c, p, d) {
    c.leap = { id: p.id, d: d / p.len, x: c.x, y: c.y, t: 0, time: clamp(Math.hypot(pointOn(p, d).x - c.x, pointOn(p, d).y - c.y) / 420, 0.5, 1.1) };
    c.perch = null; c.state = "idle"; c.timer = 3; c.hop = 0; c.hopV = 0; c.fly = 0;
  }

  function jumpDown(c, push) {
    const y = c.y;
    c.skip = c.perch ? c.perch.id : c.leap ? c.leap.id : null;
    c.perch = c.leap = c.prep = null; c.cling = false; c.hug = 0;
    const spot = nudgeOutOfCards(c.x, clamp(rand(floorTop() + 24, H - 40), floorTop() + 10, H - 20));
    c.x = clamp(c.x, 20, W - 20); c.y = spot.y;
    c.air = Math.max(0, c.y - y); c.vUp = 300; c.ang = c.turn || 0; c.av = 0; c.turn = 0; c.skips = 2;
    c.fly = 1; c.vx = push || (Math.random() < 0.5 ? -1 : 1) * rand(50, 130); c.vy = 0;
    c.state = "wander"; c.timer = rand(1.5, 3); pickTarget(c);
  }

  function wantClimb(c) {
    if (!perches.length || c.spec.gait === "float") return false;
    const floorKinds = perches.filter((p) => !critters.some((o) => o !== c && o.perch && o.perch.id === p.id && p.kind !== "tree"));
    if (!floorKinds.length) return false;
    const p = Math.random() < 0.5 ? pickOne(floorKinds.filter((q) => q.kind === "tree")) || pickOne(floorKinds) : pickOne(floorKinds);
    if (p.kind === "tree") { c.tx = p.pts[0][0]; c.ty = clamp(p.pts[0][1] + 6, floorTop() + 4, H - 20); }
    else {
      c.tx = clamp(rand(p.pts[0][0], p.pts[p.pts.length - 1][0]), 40, W - 40);
      c.ty = floorTop() + 40;
      const free = nudgeOutOfCards(c.tx, c.ty);
      c.tx = free.x; c.ty = Math.max(free.y, floorTop() + 12);
    }
    c.state = "goClimb"; c.climbTo = p.id; c.timer = 9;
    return true;
  }

  function beginClimb(c) {
    const p = perchById(c.climbTo);
    if (!p) { c.state = "wander"; pickTarget(c); return; }
    if (p.kind === "tree") {
      c.perch = { id: p.id, u: 0, goal: rand(p.start + 10, p.reach) / p.len };
      c.state = "climb"; c.timer = 30; c.hop = 0; c.hopV = 0;
    } else { const at = rand(p.len * 0.12, p.len * 0.88); c.leap = null; startTrick(c, "crouchUp", { go: () => { const now = perchById(p.id); if (now) leapTo(c, now, at); } }); }
  }

  function nextPerchMove(c, p) {
    const r = Math.random();
    if (nearestProp(c, "food", 1100) || r < 0.14) { ready(c, () => jumpDown(c), 0.55); return; }
    if (p.kind === "tree") {
      const here = c.perch.u * p.len;
      const below = perches.filter((b) => b.kind === "top" && !critters.some((o) => o !== c && o.perch && o.perch.id === b.id))
        .map((b) => ({ b: b, gap: Math.abs((b.pts[0][0] + b.pts[2][0]) / 2 - c.x), drop: b.pts[1][1] - c.y }))
        .filter((q) => q.drop > -40 && q.drop < 420 && q.gap < 220).sort((a, b) => a.gap - b.gap)[0];
      if (below && here > p.start && r < 0.62) { const b = below.b, at = b.len * rand(0.3, 0.7); ready(c, () => leapTo(c, b, at), 0.55); return; }
      c.perch.goal = rand(p.start + 6, p.reach) / p.len;
    } else {
      if (r < 0.34) { ready(c, () => jumpDown(c), 0.55); return; }
      c.perch.goal = rand(0.1, 0.9);
    }
    c.state = "climb"; c.timer = 14;
  }

  function perchStep(c, dt) {
    if (c.prep) {
      const q = c.prep;
      q.t += dt; c.vx = c.vy = 0;
      if (c.perch) { const p = perchById(c.perch.id), h = c.hug || 0; if (p) { const at = pointOn(p, c.perch.u * p.len); c.x = at.x - at.nx * h; c.y = at.y - at.ny * h; c.perch.at = null; } }
      if (q.t >= q.len) { c.prep = null; q.go(); }
      return;
    }
    if (c.leap) {
      const p = perchById(c.leap.id);
      if (!p) { jumpDown(c); return; }
      const l = c.leap, to = pointOn(p, l.d * p.len);
      l.t = Math.min(1, l.t + dt / l.time);
      const lift = Math.max(46, l.y - to.y > 0 ? 40 : 60);
      const x = l.x + (to.x - l.x) * l.t, y = l.y + (to.y - l.y) * l.t - Math.sin(l.t * Math.PI) * lift;
      c.vx = (x - c.x) / Math.max(dt, 0.001); c.vy = 0;
      c.x = x; c.y = y; c.slope = 0; c.cling = false;
      if (l.t >= 1) { settle(c, p, l.d * p.len); c.sqv = 1.8; }
      return;
    }
    const p = perchById(c.perch.id);
    if (!p) { jumpDown(c); return; }
    c.timer -= dt;
    let d = c.perch.u * p.len, moving = 0;
    const goal = Math.min(c.perch.goal * p.len, p.reach);
    const lo = pointOn(p, d - 17), hi = pointOn(p, d + 17), ux = hi.x - lo.x, uy = hi.y - lo.y, steep = Math.abs(uy) / (Math.hypot(ux, uy) || 1);
    c.cling = p.kind === "tree" && c.spec.gait !== "bounce" && (d < 30 || steep > (c.cling ? 0.52 : 0.62));
    if (c.state === "climb" || c.state === "wander") {
      if (Math.abs(goal - d) < 3) {
        d = goal; c.pull = 0; c.state = pickOne(c.cling ? ["idle"] : ["idle", "idle", "groom", "sleep"]); c.timer = c.state === "sleep" ? rand(6, 10) : c.cling ? rand(0.8, 1.6) : rand(3, 6.5);
        c.rest = c.spec.id === "sloth" ? pickOne(["hang", "hang", "drape"]) : pickOne(["drape", "drape", "sit"]);
      } else if (c.peek) { c.peek.t += dt; if (c.peek.t >= c.peek.len) { c.peek = null; c.peekIn = rand(2.5, 6); } }
      else if (c.slid > 0) { c.slid -= dt; const v = 70 * ss(c.slid / 0.4); moving = -v; d = Math.max(4, d - v * dt); if (c.slid <= 0) { c.peek = { t: 0, len: 1.0, way: Math.random() < 0.5 ? 1 : -1 }; } }
      else {
        const rush = c.spec.gait === "scurry" ? 0.35 + 1.15 * ss(Math.sin(c.born * 2.1) * 2 + 0.6) : 1;
        c.pull = 1; c.peekIn = (c.peekIn == null ? rand(1.5, 4) : c.peekIn) - dt;
        if (c.cling) {
          const v = clamp(c.speed * 0.46, 18, 52) * rush; c.pullAt = (c.pullAt || 0) + dt * clamp(v / 26 * 3.14, 2.4, 6.6);
          moving = Math.sign(goal - d) * v * (0.25 + 1.5 * Math.pow(Math.abs(Math.sin(c.pullAt)), 2)) * 1;
          if (c.peekIn <= 0) { if (goal > d && d > 60 && Math.random() < 0.22) { c.slid = 0.5; c.peekIn = 5; spawnPuff(c.x, c.y, TEX_CHIP, 2, { size: 7, max: 0.6, vy: -20 }); } else c.peek = { t: 0, len: rand(1.0, 1.7), way: Math.random() < 0.5 ? 1 : -1 }; }
        } else moving = Math.sign(goal - d) * c.speed * 0.56 * Math.min(1, 0.35 + Math.abs(goal - d) / 40) * rush;
        d += Math.sign(moving) * Math.min(Math.abs(moving) * dt, Math.abs(goal - d));
      }
    } else if (c.timer <= 0) {
      if (c.state === "happy") { c.state = "idle"; c.timer = rand(1, 2); }
      else nextPerchMove(c, p);
      if (!c.perch || c.prep) return;
    }
    if (c.state !== "climb" && c.state !== "wander") { c.pull = 0; c.peek = null; c.slid = 0; }
    c.perch.u = d / p.len;
    const at = pointOn(p, d), h = c.hug || 0, s = stage();
    c.vx = moving * at.dir; c.vy = 0;
    const tx = at.x - at.nx * h, ty = at.y - at.ny * h, was = c.perch.at || { x: c.x, y: c.y, gx: 0, gy: 0 }, off = Math.exp(-dt * 5.5);
    let gx = was.gx * off, gy = was.gy * off;
    if (Math.hypot(tx - was.x, ty - was.y) > 6) { gx += was.x - tx; gy += was.y - ty; }
    c.perch.at = { x: tx, y: ty, gx: gx, gy: gy };
    c.x = tx + gx; c.y = ty + gy;
    if (c.cling) { const way = uy > 0 ? -1 : 1; c.slope = -Math.atan2(ux * way, -uy * way); } else c.slope = Math.atan2(-uy * at.dir, ux * at.dir);
    if (s) s.press(p, 0, false, c.x, c.y);
    if (c.x < -30 || c.x > W + 30 || c.y < -20) jumpDown(c);
  }
  function ready(c, go, len) { if (!c.prep) c.prep = { t: 0, len: len || 0.42, go: () => { if (critters.indexOf(c) >= 0 && !c.held) go(); } }; }

  function nearestProp(c, kind, radius) {
    let best = null, bestD = radius * radius;
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (p.kind !== kind) continue;
      const dx = p.x - c.x, dy = p.y - c.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  const ss = (x) => { const v = clamp(x, 0, 1); return v * v * (3 - 2 * v); };
  const bell = (t, len, a, b) => ss(t / a) * ss((len - t) / (b || a));
  const beat = (t, hz) => Math.sin(t * hz * 6.28318);
  const POSE = {
    lift: 0, lean: 0, pit: 0, py: 0, pz: 0, rol: 0, under: 0, twist: 0, sx: 0, hx: 0, hy: 0, hz: 0,
    f0: 0, f1: 0, f2: 0, f3: 0, k0: 0, k1: 0, k2: 0, k3: 0, sf: 0, sb: 0, arm: 1, wing: 0, curl: 0, claw0: 0, claw1: 0,
    tx: 0, ty: 0, ear: 0, eye: 1, tuck: 0
  };
  const RATE = { f0: 24, f1: 24, f2: 24, f3: 24, k0: 24, k1: 24, k2: 24, k3: 24, eye: 26, hx: 9, hy: 6, hz: 8, wing: 28, lift: 18, py: 9, pz: 9, tx: 8, ty: 16, ear: 10, arm: 8, tuck: 7, claw0: 14, claw1: 14 };
  const LEG = ["f0", "f1", "f2", "f3"], KNEE = ["k0", "k1", "k2", "k3"];
  const stance = () => Object.assign({}, POSE);

  function wear(c, T, dt) {
    const q = c.pose || (c.pose = stance()), p = c.parts, g = p.geo, G = p.bodyGroup;
    ["rol", "pit"].forEach((k) => { const far = q[k] - T[k]; if (Math.abs(far) > 3.6) q[k] -= Math.round(far / 6.28318) * 6.28318; });
    for (const k in POSE) q[k] += (T[k] - q[k]) * (1 - Math.exp(-dt * (RATE[k] || 13)));
    const cp = Math.cos(q.pit), sp = Math.sin(q.pit), cr = Math.cos(q.rol), sr = Math.sin(q.rol), hc = g.h * 0.36, on = 1 - q.under;
    const rx = on * hc * sr, ry = on * (Math.hypot(hc * cr, g.w * sr) - hc * cr), s = 1 + q.sx;
    G.position.set(rx, q.py * (1 - cp) + q.pz * sp + ry * cp, -q.py * sp + q.pz * (1 - cp) + ry * sp);
    G.rotation.set(q.pit, q.twist, q.rol);
    G.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    p.head.rotation.set(q.hx, q.hy, q.hz);
    p.head.position.set(g.head.x, g.head.y - q.tuck * g.head.y * 0.18, g.head.z + q.tuck * Math.abs(g.head.z) * 0.7);
    p.head.scale.setScalar(1 - q.tuck * 0.28);
    for (let i = 0; i < p.legs.length; i++) {
      const L = p.legs[i];
      if (L.knee) {
        L.pivot.rotation.set(q[LEG[i]], 0, (i % 2 ? -1 : 1) * (i < 2 ? q.sf : q.sb));
        L.pivot.scale.set(1, (i < 2 ? q.arm : 1) * (1 - q.tuck * 0.5), 1);
        L.knee.rotation.x = q[KNEE[i]] * L.bend * (L.back ? 0.7 : -1.05);
      } else L.pivot.rotation.x = L.phase ? q.f1 : q.f0;
    }
    for (let i = 0; i < p.wings.length; i++) p.wings[i].rotation.z = (i % 2 ? 1 : -1) * q.wing;
    const claws = c.spec.id === "crab";
    for (let i = 0; i < p.tentacles.length; i++) {
      if (claws) { p.tentacles[i].rotation.set(i ? q.claw1 : q.claw0, 0, 0); continue; }
      p.tentacles[i].rotation.x = Math.sin(c.born * 1.7 + i * 0.8) * 0.20 + q.curl;
      p.tentacles[i].rotation.z = Math.cos(c.born * 1.4 + i * 0.8) * 0.14;
    }
    p.tail.rotation.set(q.tx, q.ty, 0);
    c.tailLag = (c.tailLag || 0) + (q.ty * 1.3 - (c.tailLag || 0)) * (1 - Math.exp(-dt * 8));
    if (p.tail2) p.tail2.rotation.set(q.tx * 0.6, c.tailLag, 0);
    for (let i = 0; i < p.ears.length; i++) p.ears[i].rotation.x = q.ear + Math.sin(c.born * 1.3 + i * 2.1) * 0.04;
    for (let i = 0; i < p.eyes.length; i++) p.eyes[i].scale.y = Math.max(0.12, q.eye);
  }

  function sit(T, g, k) {
    if (g.quad && !g.tall) {
      const a = 0.42 * k;
      T.pit += a; T.pz = g.zf; T.f0 -= a; T.f1 -= a; T.f2 += 0.85 * k; T.f3 += 0.85 * k; T.k2 += 0.5 * k; T.k3 += 0.5 * k; T.sb += 0.22 * k; T.hx -= a * 0.8;
    } else if (g.quad) { T.lift -= g.ll * 0.55 * k; T.f2 += 1.15 * k; T.f3 += 1.15 * k; T.sb += 0.25 * k; }
    else { T.lift -= g.ll * 0.55 * k; T.f0 += 0.5 * k; T.f1 += 0.5 * k; T.sx -= 0.04 * k; }
  }
  function stand(T, g, k) {
    const r = g.rear * k;
    T.pit += r; T.pz = g.zb; T.hx -= r * 0.82;
    if (g.quad) T.lift += Math.max(0, (g.tz * 0.9 - g.zb) * Math.sin(r) - g.ll * 0.45 * Math.cos(r));
    if (g.quad) { T.f2 -= r * 0.92; T.f3 -= r * 0.92; T.f0 += (g.tall ? 0.55 : 1.25) * k; T.f1 += (g.tall ? 0.55 : 1.25) * k; } else T.wing += 0.35 * k;
  }
  function bow(T, g, k) {
    if (g.quad && !g.tall) { T.pit -= 0.34 * k; T.pz = g.zb; T.f0 += 1.05 * k; T.f1 += 1.05 * k; T.f2 += 0.30 * k; T.f3 += 0.30 * k; T.hx += 0.48 * k; T.tx -= 0.45 * k; }
    else { T.pit -= 0.42 * k; T.hx += 0.35 * k; T.wing += 0.45 * k; if (g.quad) { T.f0 += 0.8 * k; T.f1 += 0.8 * k; T.f2 += 0.35 * k; T.f3 += 0.35 * k; } }
  }
  function crouch(T, g, k) {
    T.lift -= g.ll * 0.42 * k; T.f0 += 0.62 * k; T.f1 += (g.quad ? 0.62 : 0.4) * k; T.f2 -= 0.25 * k; T.f3 -= 0.25 * k; T.k2 += 0.6 * k; T.k3 += 0.6 * k; T.sx -= 0.05 * k; T.ear -= 0.15 * k;
    if (g.tall) { T.pit -= 0.3 * k; T.hx += 0.25 * k; }
  }
  function lie(T, g, k) {
    T.lift -= g.ll * 0.80 * k; T.f0 += 1.25 * k; T.f1 += (g.quad ? 1.25 : 0.6) * k; T.f2 += 1.05 * k; T.f3 += 1.05 * k; T.sb += 0.28 * k; T.sx -= 0.05 * k;
    if (g.tall) { T.pit -= 0.55 * k; T.hx += 0.35 * k; }
  }
  function onBack(T, g, k, t) {
    T.rol = Math.PI * 0.95 * k; T.hx += 0.18 * k; T.tx += 0.25 * k;
    T.f0 += (0.25 + beat(t, 0.9) * 0.38) * k; T.f1 += (0.25 - beat(t, 0.9) * 0.38) * k; T.f2 += beat(t + 0.2, 0.9) * 0.36 * k; T.f3 -= beat(t + 0.2, 0.9) * 0.36 * k;
    T.sf += 0.18 * k; T.sb += 0.25 * k; T.wing += 0.5 * k;
  }

  function gaitPose(c, T, sp, dt) {
    const p = c.parts, g = p.geo, gait = c.spec.gait, stride = sp / (c.speed || 1), k = p.root.scale.y;
    const amp = stride < 0.07 ? 0 : clamp(0.24 + stride * 0.36, 0, 0.80), run = g.quad ? ss((stride - 1.12) / 0.4) : 0;
    c.walkPhase += dt * (amp ? Math.min(13, (sp * 6.28318) / (4 * Math.max(5, g.ll * k) * Math.sin(amp))) : 0);
    const h = c.walkPhase, air = c.hop > 1;
    if (gait === "hop") {
      const up = clamp(c.hopV / 190, -1, 1);
      if (air) {
        T.pit += up * 0.20; T.hx -= up * 0.14; T.f0 += up > 0 ? -0.35 : 0.75; T.f1 = T.f0; T.wing += p.wings.length ? 0.35 + up * 0.35 : 0; T.ear -= up * 0.45;
        if (g.quad) { T.f2 += up > 0 ? -0.95 : 0.55; T.f3 = T.f2; T.pz = g.zb; } else { T.f0 = -0.5 * up; T.f1 = T.f0; }
      } else if (stride > 0.12) crouch(T, g, 0.55);
      return;
    }
    if (gait === "bounce") { T.sx += clamp(c.hopV / 1100, -0.16, 0.18) + (c.hop < 1 ? beat(c.born, 0.55) * 0.035 : 0); return; }
    if (gait === "float") { T.lift += beat(c.born, 0.26) * 3.4; T.lean += beat(c.born, 0.17) * 0.05; T.pit -= clamp(stride * 0.10, 0, 0.2); T.wing += beat(c.born, 0.45) * (0.16 + stride * 0.12); T.curl += stride * 0.22 * beat(c.born, 0.6); return; }
    if (gait === "flutter") { T.lift += beat(c.born, 0.62) * 3.6; T.lean += beat(c.born, 0.4) * 0.05; T.wing += Math.sin(c.wingPhase) * 0.85; return; }
    const s0 = Math.sin(h), s1 = Math.sin(h + Math.PI), g0 = Math.sin(h), g1 = Math.sin(h - 0.55), g2 = Math.sin(h + 2.5), g3 = Math.sin(h + 2.95), mix = (a, b) => a + (b - a) * run;
    if (g.quad) {
      T.f0 += mix(s0, g0) * amp; T.f1 += mix(s1, g1) * amp; T.f2 += mix(s1, g2) * amp; T.f3 += mix(s0, g3) * amp;
      const c0 = Math.max(0, Math.cos(h)) * amp, c1 = Math.max(0, -Math.cos(h)) * amp;
      T.k0 += c0; T.k1 += mix(c1, c0); T.k2 += mix(c1, Math.max(0, Math.cos(h + 2.5)) * amp); T.k3 += mix(c0, Math.max(0, Math.cos(h + 2.95)) * amp);
      if (g.tall) { T.f0 *= 0.45; T.f1 *= 0.45; }
      T.pit += run * Math.sin(h + 0.9) * 0.11; T.lift += run * Math.max(0, Math.sin(h + 1.9)) * 5;
    } else { T.f0 += s0 * amp; T.f1 += s1 * amp; }
    if (gait === "waddle" || g.tall) { T.lean += s0 * 0.11 * Math.min(1, stride * 1.3) * (1 - run); T.hz -= s0 * 0.07 * Math.min(1, stride); }
    else if (gait === "crawl" || gait === "wriggle") { T.twist += s0 * 0.10 * Math.min(1, stride); T.ty -= s0 * 0.25 * Math.min(1, stride); T.lift += Math.abs(s0) * 1.2 * Math.min(1, stride); T.wing += gait === "wriggle" ? 0.25 * s0 * Math.min(1, stride) : 0; }
    else { T.lift += Math.abs(s0) * 1.5 * Math.min(1, stride) * (1 - run); T.lean += s0 * 0.025 * Math.min(1, stride); T.hx += Math.sin(h * 2) * 0.035 * Math.min(1, stride); }
    if (p.wings.length && gait !== "wriggle") T.wing += 0.06 + beat(c.born, 0.3) * 0.05 + stride * 0.10;
  }

  function lookAround(c, T, dt) {
    const g = c.gaze || (c.gaze = { t: 0, y: 0, x: 0, who: null });
    g.t -= dt;
    if (g.t <= 0) {
      g.t = rand(1.1, 3.2);
      const near = critters.filter((o) => o !== c && !o.held && Math.hypot(o.x - c.x, o.y - c.y) < 320);
      g.who = near.length && Math.random() < 0.45 ? pickOne(near) : null;
      g.y = Math.random() < 0.35 ? 0 : rand(-0.75, 0.75); g.x = rand(-0.10, 0.20);
    }
    let y = g.y, x = g.x, tx = null, ty = 0;
    if (mouse.inside && c.spec.trait.curiosity > 0 && Math.hypot(mouse.x - c.x, mouse.y - c.y) < 260) { tx = mouse.x; ty = mouse.y; }
    else if (g.who && critters.indexOf(g.who) >= 0) { tx = g.who.x; ty = g.who.y - g.who.parts.height * 0.4; }
    if (tx != null) {
      y = clamp(wrapTurn(Math.atan2(-(tx - c.x), -(ty - c.y + c.parts.height * 0.4) / SIN_TILT) - c.heading), -1, 1);
      x = clamp((c.y - c.parts.height * 0.6 - ty) / 260, -0.25, 0.4);
    }
    T.hy += y * (c.parts.geo.neck); T.hx += x * 0.8; T.hz += y * -0.10;
  }

  function fwd(c, v) { return { x: -Math.sin(c.heading) * v, y: -Math.cos(c.heading) * SIN_TILT * v }; }
  const TEX_FIRE = spriteTexture((x) => { const g = x.createRadialGradient(32, 36, 2, 32, 32, 28); g.addColorStop(0, "#fff3b0"); g.addColorStop(0.4, "#ffb13d"); g.addColorStop(1, "rgba(255,80,40,0)"); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 28, 0, 6.3); x.fill(); });
  const TEX_NOTE = spriteTexture((x) => { x.fillStyle = x.strokeStyle = "#ffe9a8"; x.lineWidth = 5; x.beginPath(); x.ellipse(22, 48, 10, 7, -0.4, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(31, 46); x.lineTo(31, 12); x.quadraticCurveTo(46, 16, 46, 30); x.stroke(); });
  const every = (t, dt, gap, from, to) => t >= from && t <= to && Math.floor((t - from) / gap) !== Math.floor((t - dt - from) / gap);
  const snout = (c) => { const f = fwd(c, c.parts.geo.reach * c.parts.root.scale.y * 0.9); return { x: c.x + f.x, y: c.y + f.y - c.parts.height * c.size * 0.45 }; };
  const hoof = (c) => { const f = fwd(c, c.parts.geo.reach * c.parts.root.scale.y * 0.7); return { x: c.x + f.x, y: c.y + f.y }; };

  const TRICKS = {
    stretch: { len: 3.0, pose: (c, a, T, g) => { const t = a.t; bow(T, g, bell(t, 1.5, 0.45, 0.4)); const u = bell(t - 1.5, 1.5, 0.45, 0.45); T.pit += u * 0.14; T.f2 -= u * 0.85; T.f3 -= u * 0.85; T.hx += u * 0.35; T.sx += u * 0.04; T.eye = 1 - 0.95 * bell(t, 3, 0.6, 0.7); } },
    beg: { len: 3.4, pose: (c, a, T, g) => { const k = bell(a.t, 3.4, 0.45, 0.4); stand(T, g, k); T.hy += beat(a.t, 0.3) * 0.5 * k; T.f0 += beat(a.t, 0.35) * 0.12 * k; } },
    wave: { len: 3.2, pose: (c, a, T, g) => { const k = bell(a.t, 3.2, 0.45, 0.4), w = bell(a.t - 0.7, 1.9, 0.25); stand(T, g, k); T.f0 += (0.75 + beat(a.t, 1.7) * 0.35) * w; T.sf += 0.25 * w; T.hz += 0.18 * w; if (every(a.t, a.dt, 0.6, 0.9, 2.2)) spawnPuff(c.x, c.y - c.parts.height * c.size, TEX_HEART, 1, { size: 13 }); }, face: Math.PI },
    roll: { len: 2.5, pose: (c, a, T, g) => { crouch(T, g, bell(a.t, 0.6, 0.25)); const e = ss((a.t - 0.45) / 1.35); if (a.t > 0.4 && a.t < 1.9) { lie(T, g, bell(a.t - 0.4, 1.5, 0.2, 0.3) * 0.5); T.f0 += beat(a.t, 0.8) * 0.2; T.f3 += beat(a.t, 0.8) * 0.2; } T.rol = e * 6.28318 * a.way; a.dx = a.t > 0.45 && a.t < 1.8 ? -a.way * 48 * c.size * Math.cos(c.heading) : 0; T.hx += bell(a.t - 1.9, 0.6, 0.2) * 0.2; }, side: true, spin: "rol" },
    somersault: { len: 2.3, pose: (c, a, T, g) => { crouch(T, g, bell(a.t, 0.7, 0.35, 0.2)); const e = ss((a.t - 0.5) / 1.05), k = bell(a.t - 0.45, 1.25, 0.2); T.pit = -6.28318 * e; T.py = g.h * 0.40; T.pz = 0; T.hx -= 0.8 * k; T.f0 += 0.9 * k; T.f1 += 0.9 * k; T.f2 += 0.8 * k; T.f3 += 0.8 * k; if (a.t > 0.5 && a.t < 1.5) { const f = fwd(c, 72 * c.size); a.dx = f.x; a.dy = f.y; } sit(T, g, bell(a.t - 1.6, 0.8, 0.25, 0.3)); }, side: true, spin: "pit" },
    tail: { len: 3.4, pose: (c, a, T, g) => { const e = ss((a.t - 0.3) / 2.0); c.heading += (e - (a.e || 0)) * 6.28318 * 2 * a.way; a.e = e; const k = bell(a.t, 2.5, 0.35); T.hy += a.way * 0.95 * k * g.neck; T.twist += a.way * 0.25 * k; T.ty += a.way * 0.6 * k; T.f0 += beat(a.t, 1.7) * 0.4 * k; T.f1 -= beat(a.t, 1.7) * 0.4 * k; T.f2 -= beat(a.t, 1.7) * 0.4 * k; T.f3 += beat(a.t, 1.7) * 0.4 * k; const d = bell(a.t - 2.4, 1.0, 0.2, 0.3); sit(T, g, d); T.hz += beat(a.t, 0.9) * 0.28 * d; } },
    scratch: { len: 2.8, pose: (c, a, T, g) => { const k = bell(a.t, 2.8, 0.35), w = bell(a.t - 0.45, 1.8, 0.2); sit(T, g, k); T.hz += -0.34 * w; T.hy += 0.35 * w; T.f2 += (0.75 + beat(a.t, 2.9) * 0.42) * w; T.eye = 1 - 0.75 * w; T.ear -= 0.25 * w; } },
    dig: { len: 3.0, pose: (c, a, T, g) => { const k = bell(a.t, 2.5, 0.35); bow(T, g, k * 0.7); T.hx -= 0.75 * k; T.f0 += beat(a.t, 1.8) * 0.6 * k; T.f1 -= beat(a.t, 1.8) * 0.6 * k; if (every(a.t, a.dt, 0.28, 0.5, 2.0)) { const h = hoof(c); spawnPuff(h.x, h.y, TEX_DUST, 1, { size: 12, max: 0.6, vx: Math.sin(c.heading) * rand(30, 70), vy: rand(20, 55) }); } T.hy += beat(a.t - 2.4, 0.8) * 0.5 * bell(a.t - 2.4, 0.6, 0.15); } },
    binky: { len: 2.0, pose: (c, a, T, g) => { const t = a.t % 1.0, n = a.t < 1 ? 1 : -1; crouch(T, g, bell(t, 0.34, 0.15)); if (every(a.t, a.dt, 1, 0.24, 1.3)) c.hopV = 205; if (c.hop > 0.5) { const up = clamp(c.hopV / 200, -1, 1); T.pit += up * 0.32; T.twist += n * 0.62 * bell(t - 0.2, 0.7, 0.25); T.lean += n * 0.20 * bell(t - 0.2, 0.7, 0.25); T.f2 -= 0.8; T.f3 -= 0.4; T.f0 += 0.5; T.f1 += 0.2; T.pz = 0; const f = fwd(c, 58 * c.size); a.dx = f.x; a.dy = f.y; } else a.dx = a.dy = 0; T.ear += 0.2; } },
    pounce: { len: 2.6, pose: (c, a, T, g) => { const k = bell(a.t, 1.25, 0.35, 0.12); crouch(T, g, k * 1.15); T.pit -= 0.12 * k; T.pz = g.zb; T.twist += beat(a.t, 1.5) * 0.10 * bell(a.t - 0.45, 0.75, 0.2); T.ty += beat(a.t, 0.9) * 0.6 * k; if (every(a.t, a.dt, 9, 1.2, 1.3)) c.hopV = 165; if (c.hop > 0.5) { const up = clamp(c.hopV / 165, -1, 1), f = fwd(c, 118 * c.size); T.pit += up * 0.34; T.f0 += 1.1; T.f1 += 1.1; T.f2 -= 0.9; T.f3 -= 0.9; T.pz = 0; a.dx = f.x; a.dy = f.y; } else { a.dx = a.dy = 0; if (a.t > 1.6) { const w = bell(a.t - 1.65, 0.9, 0.2, 0.3); bow(T, g, w * 0.7); T.hx -= 0.75 * w; T.f0 += beat(a.t, 1.5) * 0.3 * w; } } }, side: true },
    flap: { len: 2.8, pose: (c, a, T, g) => { const k = bell(a.t, 2.8, 0.4), w = bell(a.t - 0.5, 1.8, 0.3); T.pit += 0.28 * k * (g.tall ? 0.4 : 1); T.hx += 0.10 * k; T.wing += (0.45 + beat(a.t, 1.6) * 0.70) * w; T.lift += Math.max(0, beat(a.t + 0.12, 1.6)) * 6 * w; } },
    peck: { len: 2.7, pose: (c, a, T, g) => { const n = a.t % 0.8, k = a.t < 2.4 ? ss(n / 0.16) * ss((0.42 - n) / 0.16) : 0; T.pit -= 0.42 * k; T.hx -= 0.62 * k; T.lift -= 1.5 * k; T.hy += (n > 0.42 ? 0.5 * (Math.floor(a.t / 0.8) % 2 ? 1 : -1) : 0); T.ty += beat(a.t, 1.2) * 0.2; if (every(a.t, a.dt, 0.8, 0.22, 2.0)) { const h = hoof(c); spawnPuff(h.x, h.y, TEX_DUST, 1, { size: 8, max: 0.4, vy: 14 }); } } },
    slide: { len: 2.6, pose: (c, a, T, g) => { const k = bell(a.t - 0.25, 2.0, 0.28, 0.4), v = a.t > 0.35 && a.t < 1.9 ? 175 * Math.pow(1 - (a.t - 0.35) / 1.55, 1.4) : 0, f = fwd(c, v * c.size); crouch(T, g, bell(a.t, 0.5, 0.2)); if (g.quad && !g.tall) lie(T, g, k); else { T.pit -= (g.upright ? 1.12 : 0.1) * k; T.py = 0; T.lift += (g.upright ? g.w * 0.55 : 0) * k; T.hx += (g.upright ? 0.75 : 0.1) * k; } T.wing += 0.55 * k; T.f0 -= 0.7 * k; T.f1 -= 0.7 * k; T.twist += beat(a.t, 0.7) * 0.12 * k; a.dx = f.x; a.dy = f.y; if (every(a.t, a.dt, 0.22, 0.4, 1.2)) spawnPuff(c.x, c.y, TEX_DUST, 1, { size: 11, max: 0.5, vy: 16 }); }, side: true },
    curl: { len: 3.6, pose: (c, a, T, g) => { const k = bell(a.t, 3.6, 0.5, 0.7), e = ss((a.t - 0.7) / 1.3); T.lift -= g.ll * 0.9 * k; T.hx -= 1.0 * k; T.tuck = 0.45 * k; T.f0 += 1.2 * k; T.f1 += 1.2 * k; T.f2 += 1.2 * k; T.f3 += 1.2 * k; T.sx -= 0.02 * k; T.pit = -6.28318 * e; T.py = g.h * 0.42; T.pz = 0; if (a.t > 0.7 && a.t < 1.9) { const f = fwd(c, 68 * c.size); a.dx = f.x; a.dy = f.y; } }, side: true, spin: "pit" },
    hide: { len: 4.2, pose: (c, a, T, g) => { const k = ss(a.t / 0.35) * (1 - 0.65 * ss((a.t - 2.0) / 0.5) - 0.35 * ss((a.t - 3.2) / 0.7)); T.tuck = k; T.lift -= g.ll * 0.85 * k; T.f0 += 0.9 * k; T.f1 += 0.9 * k; T.f2 += 0.9 * k; T.f3 += 0.9 * k; T.hy += beat(a.t, 0.45) * 0.6 * bell(a.t - 2.2, 1.2, 0.3); T.eye = 1 - 0.8 * k; } },
    loop: { len: 3.0, pose: (c, a, T, g) => { const e = ss((a.t - 0.3) / 2.2), k = bell(a.t, 3.0, 0.7); c.heading += (e - (a.e || 0)) * 6.28318 * 2 * a.way; a.e = e; T.lift += 24 * k; T.lean += a.way * 0.28 * k; T.curl += 0.55 * bell(a.t - 0.2, 1.1, 0.4) - 0.35 * bell(a.t - 1.4, 1.2, 0.4); T.wing += c.spec.gait === "flutter" ? 0 : 0.4 * k; if (every(a.t, a.dt, 0.4, 0.5, 2.4)) spawnPuff(c.x, c.y - 30, TEX_STAR, 1, { size: 9 }); } },
    spout: { len: 2.8, pose: (c, a, T, g) => { const k = bell(a.t, 2.8, 0.6); T.pit += 0.30 * k; T.lift += 8 * k; T.wing += beat(a.t, 0.9) * 0.5 * k; T.tx -= 0.4 * k; if (every(a.t, a.dt, 0.11, 0.8, 1.7)) splash(c.x, c.y - (c.parts.height + c.parts.float * SIZE) * c.size, 3, 190); } },
    jelly: { len: 2.6, pose: (c, a, T, g) => { T.sx += -0.22 * bell(a.t, 0.6, 0.3, 0.12) + 0.24 * bell(a.t - 0.5, 0.45, 0.12, 0.25); if (every(a.t, a.dt, 9, 0.55, 0.65)) c.hopV = 245; if (c.hop > 0.5) { a.up = 1; T.twist += 0; c.heading += a.dt * 5 * a.way; } if (a.up && c.hop <= 0 && !a.hit) { a.hit = a.t; c.sqv = 4; spawnPuff(c.x, c.y, TEX_DUST, 3, { size: 14, max: 0.5, vy: 14 }); } if (a.hit) { const u = a.t - a.hit; T.sx += Math.cos(u * 11) * -0.20 * Math.exp(-u * 2.6); T.lean += beat(u, 1.3) * 0.10 * Math.exp(-u * 2.2); } } },
    rear: { len: 2.8, pose: (c, a, T, g) => { const k = bell(a.t, 1.5, 0.4, 0.35) + 0.7 * bell(a.t - 1.55, 1.1, 0.35); stand(T, g, k * 0.72); T.f0 += beat(a.t, 1.5) * 0.45 * k; T.f1 -= beat(a.t, 1.5) * 0.45 * k; T.hx += 0.25 * k; T.tx -= 0.35 * k; if (c.spec.id === "unicorn" && every(a.t, a.dt, 0.16, 0.4, 2.3)) { const s = snout(c); spawnPuff(s.x, s.y - 18, TEX_STAR, 1, { size: 11 }); } }, side: true },
    roar: { len: 2.6, pose: (c, a, T, g) => { const i = bell(a.t, 0.9, 0.4), o = bell(a.t - 0.8, 1.4, 0.18, 0.4); T.pit += 0.10 * i - 0.10 * o; T.hx += 0.38 * i + 0.12 * o; T.sx += 0.05 * i; T.wing += 0.7 * o; T.tx -= 0.3 * o; T.f0 += 0.3 * o; T.f1 += 0.3 * o; if (every(a.t, a.dt, 0.09, 0.9, 1.75)) { const s = snout(c), f = fwd(c, rand(70, 120)); spawnPuff(s.x, s.y, c.spec.id === "dragon" || c.spec.id === "phoenix" ? TEX_FIRE : TEX_DUST, 1, { size: rand(9, 17), max: 0.6, vx: f.x, vy: -f.y + rand(-8, 16) }); } }, side: true },
    neck: { len: 4.0, pose: (c, a, T) => { const e = ss((a.t - 0.4) / 0.9) * (1 - ss((a.t - 2.6) / 0.9)); T.hy += 2.7 * a.way * e; T.hz += 0.25 * bell(a.t - 1.4, 1.1, 0.3); T.eye = a.t > 1.9 && a.t < 2.15 ? 0.1 : 1; }, face: Math.PI },
    sing: { len: 3.6, pose: (c, a, T, g) => { const k = bell(a.t, 3.6, 0.4); T.lean += beat(a.t, 0.8) * 0.13 * k; T.hx += (0.22 + beat(a.t, 1.6) * 0.10) * k; T.hz -= beat(a.t, 0.8) * 0.16 * k; T.lift += Math.abs(beat(a.t, 0.8)) * 2.4 * k; T.wing += (0.2 + beat(a.t, 0.8) * 0.18) * k; if (every(a.t, a.dt, 0.62, 0.5, 3.0)) { const s = snout(c); spawnPuff(s.x, s.y - 6, TEX_NOTE, 1, { size: 15, max: 1.3, vx: rand(-22, 22), vy: rand(34, 52) }); } }, face: Math.PI + 0.35 },
    claws: { len: 3.6, pose: (c, a, T) => { const k = bell(a.t, 3.6, 0.4); a.dx = beat(a.t, 0.45) * 62 * k; T.claw0 = (0.5 + beat(a.t, 0.9) * 0.5) * k; T.claw1 = (0.5 - beat(a.t, 0.9) * 0.5) * k; T.f0 += beat(a.t, 1.9) * 0.3 * k; T.f1 -= beat(a.t, 1.9) * 0.3 * k; T.lift += Math.abs(beat(a.t, 0.9)) * 2.5 * k; }, face: Math.PI },
    croak: { len: 2.8, pose: (c, a, T, g) => { const n = a.t % 0.9, k = bell(n, 0.7, 0.25); T.sx += 0.07 * k; T.hx += 0.22 * k; sit(T, g, 0.35); if (every(a.t, a.dt, 0.9, 0.25, 2.3)) { const s = snout(c); spawnPuff(s.x, s.y, TEX_NOTE, 1, { size: 12, max: 0.9 }); } } },
    shake: { len: 1.5, pose: (c, a, T) => { const k = bell(a.t, 1.5, 0.35, 0.6); T.twist += beat(a.t, 2.6) * 0.16 * k; T.lean += beat(a.t, 2.6) * 0.09 * k; T.hz -= beat(a.t - 0.07, 2.6) * 0.30 * k; T.ty += beat(a.t - 0.14, 2.6) * 0.6 * k; T.ear -= 0.2 * k; T.eye = 1 - 0.9 * k; if (a.wet && every(a.t, a.dt, 0.13, 0.25, 1.1)) splash(c.x, c.y - c.parts.height * c.size * 0.5, 3, 95); } },
    dizzy: { len: 2.8, pose: (c, a, T, g) => { const k = bell(a.t, 2.8, 0.25, 0.7); sit(T, g, k); T.hz += Math.sin(a.t * 4.4) * 0.30 * k; T.hx += Math.cos(a.t * 4.4) * 0.18 * k; T.lean += Math.sin(a.t * 4.4 - 0.8) * 0.06 * k; T.eye = 0.45; if (every(a.t, a.dt, 0.34, 0.1, 2.1)) spawnPuff(c.x + Math.sin(a.t * 5) * 14, c.y - c.parts.height * c.size * 1.02, TEX_STAR, 1, { size: 11, max: 0.7, vx: Math.cos(a.t * 5) * 34, vy: 8 }); } },
    zen: { len: 5.0, pose: (c, a, T, g) => { const k = bell(a.t, 5.0, 0.6); sit(T, g, k); T.eye = 1 - 0.95 * bell(a.t - 0.5, 4, 0.5); T.sx += beat(a.t, 0.25) * 0.02; if (every(a.t, a.dt, 1.3, 1.0, 4.0)) spawnPuff(c.x, c.y - c.parts.height * c.size, TEX_PETAL, 1, { size: 10, max: 1.4, vy: 18 }); } }
  };
  TRICKS.crouchUp = { len: 0.5, pose: (c, a, T, g) => { crouch(T, g, ss(a.t / 0.3)); T.hx += 0.35 * ss(a.t / 0.3); } };
  const REPERTOIRE = {
    cat: "stretch pounce scratch tail roll wave", shiba: "tail roll dig beg stretch wave scratch", corgi: "tail roll dig stretch beg pounce", rabbit: "binky binky beg dig scratch", hamster: "beg wave dig somersault scratch",
    pig: "dig roll beg tail", redpanda: "beg wave roll somersault stretch", panda: "somersault roll somersault wave zen", fox: "pounce pounce dig tail stretch", bear: "beg wave somersault scratch roll", deer: "binky rear stretch",
    capybara: "zen zen stretch roll", hedgehog: "curl curl dig beg", squirrel: "beg dig wave tail somersault", raccoon: "beg wave dig somersault roll", koala: "wave zen scratch beg", sloth: "wave zen stretch", tiger: "pounce roar roll stretch tail",
    penguin: "slide slide flap wave", seal: "slide slide flap roll", otter: "slide roll beg wave somersault", whale: "spout loop", crab: "claws", octopus: "loop", axolotl: "wave stretch roll", turtle: "hide hide stretch", frog: "croak binky croak",
    duck: "peck flap sing", chicken: "peck peck flap", cow: "binky rear scratch stretch", horse: "rear rear binky", sheep: "binky binky scratch", owl: "neck neck flap", parrot: "sing sing flap neck", unicorn: "rear rear binky", dino: "roar tail wave",
    dragon: "roar roar flap wave", phoenix: "roar flap sing", slime: "jelly", bee: "loop", butterfly: "loop"
  };
  const tricksOf = (c) => (REPERTOIRE[c.spec.id] || "stretch beg").split(" ");
  function startTrick(c, k, more) {
    const d = TRICKS[k];
    c.state = "trick"; c.act = Object.assign({ k: k, t: 0, dt: 0, dx: 0, dy: 0, way: Math.random() < 0.5 ? 1 : -1 }, more); c.timer = d.len; c.target = null; c.path = c.pathGoal = null;
    c.turnTo = d.face != null ? d.face : d.side ? (Math.sin(c.heading) >= 0 ? 1 : -1) * 1.45 : null;
  }

  function groomPose(c, T, g, t) {
    const k = ss(t / 0.5);
    if (g.quad) {
      sit(T, g, k); const w = ss((t - 0.4) / 0.4);
      T.f0 += (1.15 + beat(t, 1.0) * 0.16) * w; T.k0 += 0.4 * w; T.hx -= (0.22 + beat(t, 1.0) * 0.13) * w; T.hz += (0.16 + beat(t, 0.5) * 0.06) * w; T.hy += 0.18 * w; T.eye = 1 - 0.85 * w;
    } else { const w = ss((t - 0.2) / 0.5), s = c.side || 1; T.hy += s * 1.15 * w * g.neck; T.hx -= (0.25 + beat(t, 1.3) * 0.14) * w; T.wing += (0.35 + beat(t, 0.6) * 0.12) * w; T.lean += s * 0.06 * w; T.eye = 1 - 0.8 * w; }
  }
  function swimPose(c, T, g, m, sp, dt) {
    const p = c.parts, t = c.born, unit = c.spec.scale * SIZE, body = p.height / unit, airyOne = c.spec.gait === "float";
    let deep = body * (airyOne ? 0.26 : 0.40 + 0.03 * beat(t, 0.33));
    c.walkPhase += dt * (4.2 + Math.min(1.5, sp / 60) * 2.6);
    const s = Math.sin(c.walkPhase), u = Math.cos(c.walkPhase);
    T.f0 += s * 0.6; T.f1 -= s * 0.6; T.f2 -= u * 0.5; T.f3 += u * 0.5; T.k0 += Math.max(0, u) * 0.5; T.k1 += Math.max(0, -u) * 0.5;
    T.pit += 0.12 + beat(t, 0.41) * 0.03; T.lean += beat(t, 0.30) * 0.05; T.wing += 0.25 + s * 0.35; T.ty += beat(t, 0.8) * 0.3; T.curl += s * 0.25;
    const g2 = m.game;
    if (g2) {
      g2.t += dt;
      const k = bell(g2.t, g2.len, 0.6, 0.6);
      if (g2.k === "back") { onBack(T, g, k, t * 0.6); T.pit *= 1 - k; T.hx -= 0.95 * k; T.f0 += 0.7 * k; T.f1 += 0.7 * k; T.eye = 1 - 0.7 * k; T.hx += 0.2 * k; deep *= 1 - 0.30 * k; }
      else if (g2.k === "dive") { const e = g2.t / g2.len, d = bell(g2.t, g2.len, 0.5, 0.45); T.pit += e < 0.4 ? -0.7 * bell(g2.t, g2.len * 0.5, 0.3) : 0.5 * bell(g2.t - g2.len * 0.5, g2.len * 0.5, 0.25); deep += body * 0.75 * d; if (every(g2.t, dt, 9, 0.3, 0.5) || every(g2.t, dt, 9, g2.len - 0.35, g2.len)) { splash(c.x, c.y, 9, 190); const w = pool(); if (w) w.drop(m.x, m.z, 1.2); } }
      else if (g2.k === "dabble") { T.pit = -1.25 * k; T.py = body * 0.25; T.f0 += beat(t, 1.5) * 0.5 * k; T.f1 -= beat(t, 1.5) * 0.5 * k; T.ty += beat(t, 1.6) * 0.5 * k; deep -= body * 0.08 * k; }
      else if (g2.k === "splash") { const o = g2.who; T.pit += 0.30 * k; T.f0 += (0.7 + beat(t, 1.3) * 0.7) * k; T.f1 += (0.7 - beat(t, 1.3) * 0.7) * k; T.wing += (0.4 + beat(t, 1.3) * 0.5) * k; T.hx += 0.1 * k; T.eye = 1 - 0.4 * k; if (o && every(g2.t, dt, 0.38, 0.4, g2.len - 0.4)) { const d = o.x - c.x, l = Math.abs(d) || 1; for (let i = 0; i < 4; i++) spawnPuff(c.x + (d / l) * 16, c.y - 14, SPLASH, 1, { size: rand(3, 7), max: 0.6, vx: (d / l) * rand(60, 150), vy: rand(60, 130) }); } }
      else if (g2.k === "spout") { T.pit += 0.25 * k; T.tx -= 0.5 * k; if (every(g2.t, dt, 0.10, 0.6, 1.7)) splash(c.x, c.y - body * unit * c.size * 0.8, 3, 210); }
      if (g2.t >= g2.len) m.game = null;
    } else { lookAround(c, T, dt); }
    return p.float * 0.2 - deep;
  }
  const POOL_GAMES = { otter: "back back dive", seal: "back dive dive", penguin: "dive dive", duck: "dabble dabble dive", frog: "dive", axolotl: "dive", turtle: "dive", whale: "spout spout dive", octopus: "dive", bear: "back", panda: "back", capybara: "back", raccoon: "back", dino: "dive", crab: "dive" };

  function perchPose(c, T, g, sp, dt) {
    const t = c.born, h = c.hug, q = c.prep;
    if (c.leap) {
      const l = c.leap; c.arc = Math.cos(l.t * Math.PI); airPose(c, T, g); c.arc = null; return;
    }
    const moving = sp > 3 || c.pull > 0.05;
    if (h > 0.02) {
      const f = c.pullAt || 0, s = Math.sin(f), v = moving ? 1 : 0.15, r = g.quad ? (g.tall ? 0.35 : 1.28) : 0.45;
      T.pit += r * h; T.hx -= r * 0.42 * h; T.sf += 0.62 * h; T.sb += 0.62 * h;
      if (g.quad) { T.f0 += (0.62 + s * 0.62 * v) * h; T.f1 += (0.62 - s * 0.62 * v) * h; T.f2 += (-0.10 - s * 0.48 * v) * h; T.f3 += (-0.10 + s * 0.48 * v) * h; T.k2 += 0.4 * h; T.k3 += 0.4 * h; }
      else { T.f0 += s * 0.4 * h; T.f1 -= s * 0.4 * h; T.wing += (0.25 + Math.abs(s) * 0.7 * v) * h; }
      T.lean += s * 0.075 * v * h; T.sx += Math.cos(f * 2) * 0.035 * v * h; T.tx += 0.55 * h; T.ty += s * 0.35 * h; T.claw0 += (0.4 + s * 0.4) * h; T.claw1 += (0.4 - s * 0.4) * h; T.curl += 0.3 * h;
      const look = c.peek ? bell(c.peek.t, c.peek.len, 0.35) : 0;
      if (look) { T.hy += c.peek.way * 1.15 * look * g.neck; T.hx -= 0.30 * look; T.hz += c.peek.way * 0.15 * look; }
      if (c.slid > 0) { T.f0 += beat(t, 2.1) * 0.35; T.f1 -= beat(t, 2.1) * 0.35; T.ear += 0.3; T.eye = 1.1; }
    }
    if (h < 0.98) {
      const w = 1 - h, own = stance(), p = c.perch && perchById(c.perch.id), branch = p && p.kind === "tree";
      if (moving) { gaitPose(c, own, sp, dt); if (branch) { crouch(own, g, 0.35); own.lean += beat(t, 0.7) * 0.05; own.ty += beat(t, 0.7) * -0.3; } }
      else {
        const k = ss((c.since - 0.1) / 0.6);
        if (c.state === "sleep" || (branch && c.rest !== "sit")) {
          if (c.under > 0.02 || c.rest === "hang") { own.under = 1; own.rol = Math.PI * 0.98 * k; own.f0 += 0.1 + beat(t, 0.2) * 0.05; own.f2 += 0.1; own.hx -= 0.35 * k; own.lean += beat(t, 0.24) * 0.05; }
          else { own.lift -= g.ll * (branch ? 0.95 : 0.8) * k; if (branch) { own.f0 += 0.25 * k + beat(t, 0.31) * 0.10; own.f1 += 0.05 * k + beat(t + 1, 0.27) * 0.10; own.f2 += beat(t + 0.4, 0.29) * 0.10; own.f3 -= 0.15 * k; own.sf += 0.12 * k; own.sb += 0.12 * k; own.tx += 0.85 * k; own.ty += beat(t, 0.28) * 0.35; } else lie(own, g, k * 0.2); own.hx -= 0.10 * k; }
          if (c.state === "sleep") { own.eye = 1 - 0.92 * k; own.hx -= 0.14 * k; own.sx += beat(t, 0.27) * 0.025; } else lookAround(c, own, dt);
        } else { sit(own, g, k); if (c.state === "groom") groomPose(c, own, g, c.since); else lookAround(c, own, dt); own.ty += beat(t, 0.4) * 0.25; }
      }
      for (const key in own) if (key !== "eye" && key !== "arm") T[key] += own[key] * w; else T[key] = 1 + (own[key] - 1) * w;
    }
    if (q) { const k = bell(q.t, q.len + 0.12, q.len * 0.6, 0.12); crouch(T, g, k * (1 - h)); T.hx -= 0.25 * k; T.ty += beat(t, 1.0) * 0.4; }
  }

  const nearOf = (r) => ((r.a.span ? r.a.span.x : 30) + (r.b.span ? r.b.span.x : 30));
  const social = (o) => !(o.held || o.romp || o.swim || o.swing || o.fly || o.perch || o.leap || o.gone) && ["wander", "idle", "groom", "chase", "sleep"].indexOf(o.state) >= 0;
  function pickRomp(a, b) {
    if (airy(a) || airy(b)) return pickOne(["tag", "dance", "dance"]);
    const calm = a.spec.trait.energy + b.spec.trait.energy < 0.8;
    return pickOne(calm ? ["sniff", "cuddle", "cuddle", "dance"] : ["tag", "tag", "box", "box", "sniff", "over", "dance", "cuddle", "sneak"]);
  }
  function findRival(c, reach) {
    const list = critters.filter((o) => o !== c && social(o) && !(o.foeCool > 0) && Math.hypot(o.x - c.x, (o.y - c.y) * 1.6) < reach);
    return list.length ? pickOne(list) : null;
  }
  const rompCount = () => critters.filter((o) => o.romp).length / 2;
  function startRomp(a, b, k) {
    const r = { k: k || pickRomp(a, b), a: a, b: b, it: a, s: "meet", t: 0, n: 0, all: 0 };
    [a, b].forEach((x) => { x.romp = r; x.state = "romp"; x.timer = 60; x.target = null; x.act = null; x.path = x.pathGoal = null; x.go = null; x.eyeOn = x === a ? b : a; x.turnTo = null; });
    if (r.k === "tag") r.s = "bow";
    if (r.k === "sneak") r.s = "stalk";
    return r;
  }
  function endRomp(c, glad) {
    const r = c.romp;
    if (!r) return;
    [r.a, r.b].forEach((x) => {
      x.romp = null; x.go = null; x.eyeOn = null; x.turnTo = null; x.foeCool = rand(6, 13);
      if (x.state === "romp") { x.state = "idle"; x.timer = rand(1.2, 3); }
      if (glad) { x.mood = Math.max(x.mood, 0.9); spawnPuff(x.x, x.y - x.parts.height * x.size, TEX_HEART, 1, { size: 14 }); }
    });
  }
  function glide(c, x, y, dt, k) {
    const e = 1 - Math.exp(-dt * (k || 5)), pen = roam();
    const nx = clamp(x, pen.l + 16, pen.r - 16), ny = clamp(y, floorTop() + 6, pen.b - 10), was = c.x;
    c.x += (nx - c.x) * e; c.y += (ny - c.y) * e;
    c.slip = Math.abs(c.x - was) / Math.max(dt, 0.004);
  }
  function rompStep(r, dt) {
    const a = r.a, b = r.b, near = nearOf(r), it = r.it, run = it === a ? b : a, next = (s) => { r.s = s; r.t = 0; r.hit = 0; };
    if ([a, b].some((x) => x.held || x.fly || x.swim || x.swing || x.perch || x.leap || x.gone || x.state !== "romp" || critters.indexOf(x) < 0)) { endRomp(a); return; }
    r.t += dt; r.all += dt;
    if (r.all > 26) { endRomp(a, true); return; }
    a.go = b.go = null; a.slip = b.slip = 0;
    const side = a.x <= b.x ? -1 : 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const pair = (gap, k) => { glide(a, mx + side * near * gap / 2, my, dt, k); glide(b, mx - side * near * gap / 2, my, dt, k); };
    if (r.s === "meet") {
      const x = b.x + side * near * 1.05;
      a.go = { x: x, y: b.y, gas: 1.1 };
      if (Math.hypot(x - a.x, b.y - a.y) < 18 || (r.t > 0.6 && Math.hypot(a.x - b.x, (a.y - b.y) * 1.8) < near * 1.15)) next({ box: "box", sniff: "sniff", over: "duck", dance: "dance", cuddle: "settle" }[r.k] || "sniff");
      else if (r.t > 7) endRomp(a);
      return;
    }
    if (r.s === "bow") {
      if (r.t > 1.5) { r.goal = farFrom(run, it); next("run"); }
    } else if (r.s === "run") {
      const far = Math.hypot(it.x - run.x, (it.y - run.y) * 1.6);
      if (!r.goal || Math.hypot(r.goal.x - run.x, r.goal.y - run.y) < 34) r.goal = farFrom(run, it);
      run.go = { x: r.goal.x, y: r.goal.y, gas: 1.5 + clamp((90 - far) / 220, -0.35, 0.2) };
      if (r.t > 0.35) it.go = { x: run.x, y: run.y, gas: r.t > 3 ? 2.0 : 1.7 };
      if ((r.t > 1.4 && far < near * 1.08) || r.t > 6.5) { r.miss = far > near * 1.5; next(r.miss ? "puff" : "boop"); }
    } else if (r.s === "boop") {
      pair(0.98, 5);
      if (every(r.t, dt, 9, 0.38, 0.6)) { run.sqv = 1.6; run.hopV = Math.max(run.hopV, 95); spawnPuff(mx, my - run.parts.height * 0.6, TEX_STAR, 2, { size: 11 }); }
      if (r.t > 1.05) { r.n++; if (r.n >= (r.max || (r.max = randInt(2, 3)))) next("puff"); else { r.it = run; r.goal = null; next("run"); } }
    } else if (r.s === "puff") {
      if (r.t > 2.4) endRomp(a, true);
    } else if (r.s === "box") {
      pair(0.84 + Math.sin(r.t * 3.1) * 0.05, 6);
      if (r.t > 2.7) next("fall");
    } else if (r.s === "fall") {
      pair(0.74, 5);
      if (every(r.t, dt, 9, 0.45, 0.6)) { run.sqv = 2.2; spawnPuff(run.x, run.y, TEX_DUST, 2, { size: 14, max: 0.6, vy: 14 }); }
      if (every(r.t, dt, 1.0, 1.0, 3.0)) spawnPuff(mx, my - it.parts.height * it.size, TEX_HEART, 1, { size: 13 });
      if (r.t > 3.3) { r.n++; if (r.n < 2 && Math.random() < 0.55) { r.it = run; next("box"); } else next("puff"); }
    } else if (r.s === "sniff") {
      const turn = 0.17 * dt * ss(r.t / 0.8) * ss((3.6 - r.t) / 0.8);
      r.th = (r.th == null ? 0 : r.th) + turn;
      glide(a, mx + side * near * 0.49 * Math.cos(r.th), my + side * near * 0.49 * Math.sin(r.th) * 0.6, dt, 6);
      glide(b, mx - side * near * 0.49 * Math.cos(r.th), my - side * near * 0.49 * Math.sin(r.th) * 0.6, dt, 6);
      if (every(r.t, dt, 1.2, 1.4, 3.8)) spawnPuff(mx, my - Math.min(a.parts.height, b.parts.height) * 0.8, TEX_HEART, 1, { size: 13 });
      if (r.t > 4.2) endRomp(a, true);
    } else if (r.s === "duck") {
      const x = run.x + (it.x <= run.x ? -1 : 1) * near * 2.0, pen = roam();
      r.back = r.back || { x: clamp(x, pen.l + 30, pen.r - 30), y: run.y + 1 };
      it.go = { x: r.back.x, y: r.back.y, gas: 1 };
      if (Math.hypot(it.x - r.back.x, it.y - r.back.y) < 26 || r.t > 3.5) { r.back = null; next("dash"); }
    } else if (r.s === "dash") {
      if (r.t > 0.35) it.go = { x: run.x, y: run.y + 1, gas: 1.6 };
      if (Math.abs(it.x - run.x) < near * 1.12 || r.t > 3) {
        const s = it.x <= run.x ? -1 : 1, pen = roam(), x = run.x - s * near * 1.12;
        if (x < pen.l + 20 || x > pen.r - 20 || Math.abs(it.x - run.x) > near * 1.7) { next("puff"); return; }
        r.from = { x: it.x, y: it.y }; r.to = { x: x, y: run.y + 1 }; next("leap");
      }
    } else if (r.s === "leap") {
      const e = Math.min(1, r.t / 0.82);
      it.x = r.from.x + (r.to.x - r.from.x) * e; it.y = r.from.y + (r.to.y - r.from.y) * e;
      it.over = Math.sin(e * Math.PI) * (run.parts.height * run.size * 0.95 + 8); it.arc = Math.cos(e * Math.PI); it.eyeOn = null; it.turnTo = r.to.x > r.from.x ? -Math.PI / 2 : Math.PI / 2;
      if (e >= 1) { it.over = 0; it.arc = null; it.sqv = 2.4; it.turnTo = null; it.eyeOn = run; spawnPuff(it.x, it.y, TEX_DUST, 2, { size: 13, max: 0.5, vy: 12 }); next("land"); }
    } else if (r.s === "land") {
      if (r.t > 0.9) { r.n++; if (r.n >= (r.max || (r.max = randInt(2, 4)))) next("puff"); else { r.it = run; next("duck"); } }
    } else if (r.s === "dance") {
      r.c = r.c || { x: mx, y: my, th: side < 0 ? Math.PI : 0 };
      r.c.th += dt * 1.15 * ss(r.t / 0.9) * ss((6.4 - r.t) / 0.9);
      const w = near * 0.66;
      [[a, 0], [b, Math.PI]].forEach((q) => { const h = r.c.th + q[1]; glide(q[0], r.c.x + Math.cos(h) * w, r.c.y + Math.sin(h) * w * 0.55, dt, 7); });
      if (every(r.t, dt, 1.1, 0.8, 6)) spawnPuff(r.c.x, r.c.y - 26, Math.random() < 0.5 ? TEX_NOTE : TEX_HEART, 1, { size: 14, max: 1.1 });
      if (r.t > 6.6) endRomp(a, true);
    } else if (r.s === "settle") {
      pair(0.70, 3.2);
      if (r.t > 1.3) next("cuddle");
    } else if (r.s === "cuddle") {
      if (every(r.t, dt, 1.6, 0.8, 5)) spawnPuff(mx, my - Math.max(a.parts.height, b.parts.height) * a.size, TEX_HEART, 1, { size: 14 });
      if (r.t > 5.2) { if (Math.random() < 0.55) next("nap"); else endRomp(a, true); }
    } else if (r.s === "nap") {
      if (every(r.t, dt, 1.3, 0.6, 7)) spawnPuff(mx + 6, my - a.parts.height * a.size * 0.8, TEX_ZZZ, 1, { size: 14, max: 1.6, vx: 12, vy: 34 });
      if (r.t > 7) endRomp(a);
    } else if (r.s === "stalk") {
      const far = Math.hypot(a.x - b.x, (a.y - b.y) * 1.6);
      b.eyeOn = null;
      a.go = { x: b.x, y: b.y, gas: far > near * 3 ? 0.9 : 0.42 };
      if (far < near * 1.75) next("wiggle"); else if (r.t > 9) endRomp(a);
    } else if (r.s === "wiggle") {
      if (r.t > 1.0) { r.from = { x: a.x, y: a.y }; r.to = { x: b.x + side * near * 0.95, y: b.y }; next("spring"); }
    } else if (r.s === "spring") {
      const e = Math.min(1, r.t / 0.55);
      a.x = r.from.x + (r.to.x - r.from.x) * e; a.y = r.from.y + (r.to.y - r.from.y) * e; a.over = Math.sin(e * Math.PI) * 26; a.arc = Math.cos(e * Math.PI);
      if (e >= 1) { a.over = 0; a.arc = null; a.sqv = 2; b.hopV = 190; b.eyeOn = a; b.startle = 1; spawnPuff(b.x, b.y - b.parts.height * b.size, TEX_STAR, 3, { size: 12 }); r.k = "tag"; r.it = b; r.max = 2; next("gasp"); }
    } else if (r.s === "gasp") {
      if (r.t > 1.0) { r.goal = null; next("run"); }
    }
  }
  function farFrom(run, it) {
    let best = null;
    for (let i = 0; i < 7; i++) {
      const p = freePoint();
      if (!p) continue;
      const w = pool();
      if (w && (w.sea(p.x, p.y) || w.depth(p.x, p.y) > 0)) continue;
      const ax = p.x - run.x, ay = p.y - run.y, bx = it.x - run.x, by = it.y - run.y, turn = (ax * bx + ay * by) / ((Math.hypot(ax, ay) || 1) * (Math.hypot(bx, by) || 1));
      const s = Math.min(420, Math.hypot(ax, ay)) - turn * 260;
      if (!best || s > best.s) best = { x: p.x, y: p.y, s: s };
    }
    return best || { x: clamp(run.x + rand(-200, 200), 60, W - 60), y: run.y };
  }
  function rompPose(c, T, g) {
    const r = c.romp, lead = c === r.it, t = r.t, ph = c === r.a ? 0 : 0.5, s = r.s;
    if (s === "meet") { if (c === r.b) sit(T, g, ss(t / 0.5) * 0.8); }
    else if (s === "bow") {
      if (lead) { const k = bell(t, 1.5, 0.35, 0.25); bow(T, g, k); T.ty += beat(t, 2.0) * 0.6 * k; }
      else { T.hz += beat(t, 0.6) * 0.14; T.ty += beat(t, 1.2) * 0.4; crouch(T, g, bell(t - 1.0, 0.7, 0.3, 0.2) * 0.8); }
    } else if (s === "run") { T.ear -= 0.25; T.tx -= 0.2; if (lead && t < 0.4) crouch(T, g, 0.6); else if (!lead) T.hy += beat(t, 0.35) * 0.35 * g.neck; }
    else if (s === "boop") {
      if (lead) { const k = bell(t, 1.05, 0.3, 0.35); T.pit += 0.16 * k; T.pz = g.zb; T.f0 += (1.0 + 0.35 * bell(t - 0.25, 0.35, 0.12)) * k; T.hx -= 0.1 * k; T.wing += 0.5 * k; T.claw0 += 0.7 * k; }
      else { crouch(T, g, bell(t, 0.7, 0.3) * 0.6); T.hz += 0.18 * bell(t, 0.8, 0.3); }
      T.ty += beat(t, 1.6) * 0.5;
    } else if (s === "puff") { sit(T, g, ss(t / 0.45)); T.hx += 0.10 + beat(t, 1.5) * 0.05; T.sx += beat(t, 1.5) * 0.018; T.ty += beat(t, 1.4) * 0.5; }
    else if (s === "box") {
      const k = bell(t, 2.7, 0.45, 0.35), u = beat(t + ph * 0.8, 0.8);
      stand(T, g, k * (0.62 + u * 0.10)); T.f0 += (0.25 + beat(t + ph * 0.7, 1.25) * 0.45) * k; T.f1 += (0.25 - beat(t + ph * 0.7, 1.25) * 0.45) * k; T.lean += u * 0.05 * k; T.hz += beat(t + ph, 0.55) * 0.16 * k;
      T.wing += (0.3 + beat(t + ph * 0.6, 1.3) * 0.35) * k; T.claw0 += (0.5 + beat(t, 1.1) * 0.4) * k; T.claw1 += (0.5 - beat(t, 1.1) * 0.4) * k; if (!g.quad) T.pit += beat(t + ph, 0.9) * 0.16 * k; T.ty += beat(t, 1.1) * 0.35; T.ear -= 0.15 * k;
    } else if (s === "fall") {
      if (lead) { const k = bell(t - 0.2, 2.9, 0.4, 0.5); T.pit -= 0.10 * k; T.pz = g.zb; T.f0 += (0.55 + beat(t, 0.8) * 0.3) * k; T.hx -= (0.30 + beat(t, 0.7) * 0.12) * k; T.ty += beat(t, 1.7) * 0.6 * k; T.hz += beat(t, 0.5) * 0.12 * k; }
      else { const k = ss((t - 0.1) / 0.6) * (1 - ss((t - 2.6) / 0.6)); onBack(T, g, g.quad ? k : k * 0.45, t); T.hz += beat(t, 0.5) * 0.15 * k; }
    } else if (s === "sniff") {
      const u = beat(t + ph * 0.9, 0.55);
      T.pit -= 0.05; T.hx += -0.12 + u * 0.16; T.hz += u * 0.14; T.hy += beat(t + ph, 0.3) * 0.16; T.ty += beat(t + ph, 1.3) * 0.45; T.ear += 0.06;
      if (c === r.b && t > 2.4) { T.hz += 0.24 * bell(t - 2.4, 1.6, 0.4); T.eye = 1 - 0.8 * bell(t - 2.4, 1.6, 0.4); }
    } else if (s === "duck" || s === "dash" || s === "leap" || s === "land") {
      if (!lead) { const k = s === "duck" ? ss(t / 0.5) : s === "land" ? 1 - ss(t / 0.5) : 1; lie(T, g, k); if (s === "leap") { T.hx += 0.25; T.eye = 0.3; T.ear -= 0.3; } T.ty += beat(t, 0.9) * 0.25; }
      else if (s === "dash" && t < 0.4) crouch(T, g, 0.7);
      else if (s === "leap") airPose(c, T, g);
      else if (s === "land") sit(T, g, ss(t / 0.4) * 0.6);
    } else if (s === "dance") {
      const k = bell(t, 6.6, 0.8), u = beat(t, 0.9);
      T.lift += Math.abs(u) * 5 * k; T.lean += u * 0.12 * k * (ph ? -1 : 1); T.hz -= u * 0.14 * k * (ph ? -1 : 1); T.wing += (0.3 + u * 0.3) * k; T.ty += u * 0.5 * k; T.claw0 += (0.4 + u * 0.4) * k; T.claw1 += (0.4 - u * 0.4) * k;
      if (g.quad) stand(T, g, 0.32 * ss(Math.sin(t * 0.95) * 1.6) * k);
    } else if (s === "settle" || s === "cuddle" || s === "nap") {
      const k = s === "settle" ? ss((t - 0.5) / 0.7) : 1, way = c.x < (r.a === c ? r.b : r.a).x ? 1 : -1;
      if (s === "nap") { lie(T, g, ss(t / 0.7)); T.eye = 1 - 0.9 * ss(t / 0.8); T.sx += beat(t + ph * 0.6, 0.27) * 0.025; T.hx -= 0.22; } else sit(T, g, k);
      T.lean -= way * 0.10 * k; T.hz -= way * 0.14 * k;
      if (s === "cuddle" && lead) { const w = bell(t - 0.6, 3.2, 0.5); T.hy -= way * 0.85 * w * g.neck; T.hx += (beat(t, 1.0) * 0.14 - 0.05) * w; T.eye = 1 - 0.5 * w; } else if (s === "cuddle") T.eye = 1 - 0.9 * bell(t - 0.8, 3.4, 0.5);
    } else if (s === "stalk") { if (lead) { crouch(T, g, 0.95); T.hx += 0.1; T.ty += beat(t, 0.5) * 0.35; } else sit(T, g, ss(t / 0.6)); }
    else if (s === "wiggle") { if (lead) { crouch(T, g, 1.1); T.twist += beat(t, 1.7) * 0.11; T.ty += beat(t, 1.0) * 0.5; } else { sit(T, g, 1); T.hy += 0.5 * beat(t, 0.4); } }
    else if (s === "spring") { if (lead) airPose(c, T, g); }
    else if (s === "gasp") { if (c === r.b) { T.pit += 0.12 * bell(t, 0.9, 0.12, 0.4); T.ear += 0.3; T.tx -= 0.4; } else { bow(T, g, bell(t, 1.0, 0.25) * 0.7); T.ty += beat(t, 1.8) * 0.6; } }
  }
  function airPose(c, T, g) {
    const up = c.arc || 0;
    T.pit += up * 0.38; T.hx -= up * 0.20; T.f0 += 1.0 - Math.max(0, -up) * 0.35; T.f1 += 0.85 - Math.max(0, -up) * 0.35; T.f2 -= 0.95; T.f3 -= 0.8; T.wing += 0.7; T.ear -= up * 0.3; T.tx -= up * 0.3; if (!g.quad) { T.f0 = T.f1 = -0.5; }
  }

  function bounceSoft(c, dt) {
    c.sq = c.sq || 0; c.sqv = c.sqv || 0;
    c.sqv += (-c.sq * 460 - c.sqv * 17) * dt;
    c.sq = clamp(c.sq + c.sqv * dt, -0.16, 0.30);
    const r = c.parts.root.scale, k = c.spec.scale * SIZE * c.size;
    r.set(k * (1 + c.sq * 0.45), k * (1 - c.sq), k * (1 + c.sq * 0.45));
  }

  function hangPose(c, dt, up, pivot, T) {
    const p = c.parts, h = pivot / liftOf(c);
    p.root.rotation.z = 0;
    bounceSoft(c, dt);
    p.yaw.rotation.y = c.heading;
    p.bob.position.set(Math.sin(c.ang) * h, up / liftOf(c) + p.float + h - Math.cos(c.ang) * h, 0);
    p.bob.rotation.set(0, 0, c.ang);
    const far = clamp(1 - up / (H * 0.7), 0.35, 1);
    p.shadow.scale.set(p.foot[0] * far, p.foot[1] * far, 1);
    p.shadow.material.opacity = 0.45 * far * far;
    c.blink -= dt;
    if (c.blink < 0.10) T.eye = 0.1;
    if (c.blink < -0.04) c.blink = rand(1.6, 5);
    wear(c, T, dt);
  }
  const tall = (g, a) => (g.quad ? (g.zb - g.head.z) * Math.sin(g.rear * a) + g.head.y * Math.cos(g.rear * a) : g.head.y) * 1;

  function dangle(c, dt) {
    c.mood = Math.max(0, c.mood - dt * MOOD_DECAY);
    if (c.romp) endRomp(c);
    c.perch = c.leap = c.prep = c.act = null; c.swim = c.swing = null; c.freed = null; c.rise = 0; c.over = 0; c.arc = null; c.slope = 0; c.vUp = 0; c.hug = 0;
    c.size += (depthAt(c.home) - c.size) * Math.min(1, dt * 7);
    const go = 1 - Math.exp(-dt * 9), g = c.parts.geo, lift = liftOf(c);
    if (drag.moved) { c.grip += ((tall(g, 0.8) + c.parts.float) * lift - c.grip) * go; c.gripX -= c.gripX * go; }
    const was = c.handV;
    c.handV += ((c.x - c.handX) / Math.max(dt, 0.004) - c.handV) * Math.min(1, dt * 14);
    c.handX = c.x;
    c.av += ((clamp(c.handV * -0.0011, -1.1, 1.1) - c.ang) * 62 - c.av * 6.2) * dt;
    c.ang += c.av * dt;
    c.sway = (c.sway || 0) + (c.swayV || 0) * dt;
    c.swayV = (c.swayV || 0) + ((c.av * 0.20 - c.sway) * 44 - (c.swayV || 0) * 4.4) * dt;
    c.shook = Math.max(0, (c.shook || 0) - dt * 0.7);
    if (was * c.handV < 0 && Math.abs(was - c.handV) > 160) c.shook = Math.min(3, c.shook + 0.45);
    c.holdT = (c.holdT || 0) + dt;
    const feet = c.y + c.grip, base = Math.max(c.home, feet);
    c.heading = angleLerp(c.heading, Math.PI + clamp(-c.handV * 0.0012, -0.8, 0.8), Math.min(1, dt * 4));
    c.parts.root.position.set(c.x + c.gripX, -base, 11000);
    const T = stance(), t = c.born, k = ss(c.holdT / 0.5), n = c.holdT % 4.2, kick = bell(n - 1.1, 1.5, 0.3, 0.5) * (c.holdT < 12 ? 1 : 0.4), s = clamp(c.sway, -0.7, 0.7);
    stand(T, g, 0.80 * k);
    if (g.quad) {
      const loose = g.tall ? 0.4 : 0.62;
      T.f0 -= loose * k; T.f1 -= loose * k; T.f0 += beat(t, 0.31) * 0.09 + beat(t, 1.25) * 0.24 * kick; T.f1 += beat(t + 0.7, 0.29) * 0.09 - beat(t, 1.25) * 0.24 * kick;
      T.f2 += 0.35 * k + beat(t + 0.3, 0.33) * 0.10 + beat(t + 0.2, 1.25) * 0.40 * kick; T.f3 += 0.35 * k + beat(t + 1.1, 0.30) * 0.10 - beat(t + 0.2, 1.25) * 0.40 * kick;
      T.k2 += 0.35; T.k3 += 0.35;
    } else { T.f0 += beat(t, 1.1) * 0.35 * kick - 0.2; T.f1 -= beat(t, 1.1) * 0.35 * kick + 0.2; T.wing += (c.parts.wings.length ? 0.1 + kick * (0.35 + beat(t, 1.7) * 0.45) : 0); }
    T.sb += 0.12; T.twist = -s * 0.9; T.lean = s * 0.35; T.hz = -c.ang * 0.35 + s * 0.4; T.hy += beat(t, 0.14) * 0.45 * g.neck; T.hx += beat(t, 0.21) * 0.07;
    T.ty = s * 1.2 + beat(t, 0.4) * 0.2; T.tx = 0.45; T.ear = -0.15 - Math.abs(s) * 0.3; T.curl = 0.25 + beat(t, 0.4) * 0.15; T.claw0 = T.claw1 = 0.4 + kick * beat(t, 1.0) * 0.3;
    if (c.shook > 1.4) { T.eye = 0.4; T.hz += Math.sin(t * 5) * 0.2; }
    hangPose(c, dt, base - feet, Math.max(0, c.grip - c.parts.float * lift), T);
  }


  function soar(c, dt) {
    const bird = c.parts.wings.length > 0 && c.spec.id !== "penguin" && c.spec.extras.indexOf("sideFlippers") < 0 && c.spec.extras.indexOf("claws") < 0;
    const G = gravity() * (bird && c.vUp < 0 ? 0.45 : 1), was = c.y - c.air;
    c.vUp -= G * dt;
    if (bird) c.vUp = Math.max(c.vUp, -620);
    c.air += c.vUp * dt;
    c.vx *= Math.exp(-dt * 0.25);
    c.x += c.vx * dt;
    const side = Math.max(22, c.spec.body.w * liftOf(c));
    if (c.x < side && c.vx < 0) { c.x = side; c.vx *= -0.5; c.av *= -0.6; c.sqv = 2; }
    if (c.x > W - side && c.vx > 0) { c.x = W - side; c.vx *= -0.5; c.av *= -0.6; c.sqv = 2; }
    c.size += (depthAt(c.y) - c.size) * Math.min(1, dt * 4);
    const left = (c.vUp + Math.sqrt(Math.max(0, c.vUp * c.vUp + 2 * G * Math.max(0, c.air)))) / G;
    if (left < 0.55 || bird) {
      const flat = Math.round((c.ang + c.av * Math.min(left * 0.4, 0.11)) / 6.28318) * 6.28318;
      c.av += ((flat - c.ang) * 130 - c.av * 20) * dt;
    }
    c.ang += c.av * dt;
    if (Math.abs(c.vx) > 60) c.heading = angleLerp(c.heading, Math.atan2(-c.vx, -90), Math.min(1, dt * 6));
    if (c.vUp < 0) {
      const feet = c.y - Math.max(0, c.air);
      for (let i = 0; i < perches.length; i++) {
        const on = perches[i].id !== c.skip && dropOnto(perches[i], c.x);
        if (on && was <= on.y + 6 && feet >= on.y - 2) { c.turn = wrapTurn(c.ang); c.sqv = Math.min(5, -c.vUp * 0.005); settle(c, perches[i], on.d); return; }
      }
    }
    if (c.vUp < 260 && !airy(c) && !(c.born - c.freed < 4)) {
      const hy = c.y - c.air - c.parts.height * c.size * 0.8, hit = tips().find((q) => Math.hypot(q.x - c.x, q.y - hy) < 34);
      if (hit) { const vx = c.vx; hopOn(c, hit.id); c.y = hy + c.parts.height * c.size * 0.8; c.swing.y = c.y; c.swing.time = 0.09; const s = stage(); if (s) s.push(hit.id, clamp(vx * 0.35, -260, 260)); return; }
    }
    if (c.air <= 0 && !floats(c)) { const w = pool(); if (w && w.depth(c.x, c.y) > 0.22) { c.air = 0; c.fly = 0; c.vUp = 0; c.ang = 0; c.turn = 0; c.parts.bob.position.x = 0; if (wadeIn(c, true)) return; } }
    if (c.air <= 0) {
      const hit = -c.vUp;
      c.air = 0; c.sqv = Math.min(6.5, hit * 0.0052);
      spawnPuff(c.x, c.y, TEX_DUST, hit > 700 ? 5 : 2, { size: 16, max: 0.6, vy: 12 });
      if (hit > 760 && c.skips < 2) { c.skips++; c.vUp = hit * 0.24; c.vx *= 0.5; }
      else {
        const spot = nudgeOutOfCards(c.x, c.y);
        c.x = spot.x; c.y = spot.y; c.fly = 0; c.hop = 0; c.hopV = 0; c.vUp = 0; c.vx *= 0.35; c.turn = wrapTurn(c.ang); c.ang = 0; c.startle = hit > 700 ? 0.45 : 0;
        c.path = null; c.pathGoal = null; c.stuckTimer = 0; c.lastX = c.x; c.lastY = c.y;
        c.parts.bob.position.x = 0; c.holdT = 0; c.land = 0.3;
        if (c.shook > 1.2) startTrick(c, "dizzy"); else if (hit > 620 && c.parts.geo.quad) startTrick(c, "shake"); else if (c.state === "idle") { c.rest = "stand"; }
        c.shook = 0;
        return;
      }
    }
    c.hop = c.air / liftOf(c);
    c.parts.root.position.set(c.x, -c.y, c.air > 60 ? 10500 : c.parts.root.position.z);
    const T = stance(), g = c.parts.geo, t = c.born, up = clamp(c.vUp / 700, -1, 1), fall = Math.max(0, -up), near = 1 - ss(left / 0.28);
    T.pit = up * 0.22 * (1 - near); T.hx = -up * 0.12 + 0.1 * near; T.ear = -up * 0.55; T.tx = -up * 0.5; T.ty = beat(t, 1.1) * 0.25;
    T.f0 = 0.75 + beat(t, 1.4) * 0.28 * (1 - near); T.f1 = 0.75 - beat(t, 1.4) * 0.28 * (1 - near); T.f2 = -0.65 + beat(t, 1.4) * 0.26 * (1 - near); T.f3 = -0.65 - beat(t, 1.4) * 0.26 * (1 - near);
    T.sf = 0.35 * fall; T.sb = 0.35 * fall; T.wing = bird ? 0.45 + beat(t, 2.1) * 0.75 : 0.6; T.curl = 0.4 * up; T.eye = 1.12; T.claw0 = T.claw1 = 0.8;
    if (!g.quad) { T.f0 = -0.35 + beat(t, 1.5) * 0.3; T.f1 = -0.35 - beat(t, 1.5) * 0.3; }
    hangPose(c, dt, c.air, c.parts.height * c.size * 0.42 * COS_TILT, T);
  }

  function updateCritter(c, dt) {
    if (c.parts.fail) { c.gone = true; return; }
    const p = c.parts;
    const tr = c.spec.trait;
    const naughty = tr.naughty != null ? tr.naughty : 0.5;
    c.born += dt;

    if (c.state !== c.was) { c.was = c.state; c.since = 0; if (c.state === "idle") { const r = Math.random(); c.rest = c.rest === "stand" && c.land > 0 ? "stand" : r < 0.55 ? "sit" : r < 0.72 ? "lie" : "stand"; } if (c.state !== "climb") c.side = Math.random() < 0.5 ? 1 : -1; }
    c.since += dt;
    if (c.state !== "trick" && c.act) c.act = null;
    if (c.held) { dangle(c, dt); return; }
    if (c.fly) { soar(c, dt); return; }
    if (c.swing) { swingStep(c, dt); return; }
    c.swimCool -= dt; c.swingCool -= dt;
    c.foeCool = Math.max(0, c.foeCool - dt);
    const aloft = !!(c.perch || c.leap);
    if (!aloft) c.timer -= dt;
    c.mood = Math.max(0, c.mood - dt * MOOD_DECAY);
    c.fed = Math.max(0, c.fed - dt);
    c.startle = Math.max(0, c.startle - dt * 1.6);

    const bodyY = c.y - p.height * 0.5;
    const dmx = mouse.x - c.x, dmy = mouse.y - bodyY;
    const mdist = Math.sqrt(dmx * dmx + dmy * dmy);

    ground: {
    if (c.swim) { swimStep(c, dt); break ground; }
    if (aloft) { perchStep(c, dt); if (c.perch && c.swingCool <= 0 && c.state === "idle") { c.swingCool = rand(4, 9); if (Math.random() < 0.55) wantSwing(c, 270); } if (c.swing) return; break ground; }
    if (!floats(c)) { const w = pool(); if (w && w.depth(c.x, c.y) > 0.30 && wadeIn(c, false)) break ground; }
    if (mouse.inside && mdist < 110 && mouse.speed > 1400 && c.startle <= 0) {
      c.startle = 1;
      if (!c.romp) c.hopV = 105;
      spawnPuff(c.x, c.y - p.height, TEX_STAR, 2, { size: 11 });
    }

    const busy = c.state === "romp" || c.state === "trick" || c.state === "happy" || c.state === "eat" || c.state === "chew" || c.state === "nuzzle";

    if (c.ignoreProp && c.born > c.ignoreUntil) c.ignoreProp = null;

    if (c.state !== "eat") {
      const food = nearestProp(c, "food", 1100);
      if (food && food !== c.ignoreProp && !(c.act && c.act.go)) { if (c.romp) endRomp(c); c.state = "eat"; c.target = food; c.timer = 14; }
    }
    if (!busy && c.state !== "play") {
      const toy = nearestProp(c, "toy", 850);
      if (toy && toy !== c.ignoreProp && !(c.playCool > c.born) && critters.filter((o) => o.state === "play" && o.target === toy).length < 3 && Math.random() < (0.5 + naughty) * dt * 1.2) {
        c.state = "play"; c.target = toy; c.timer = rand(7, 13); c.playCool = c.born + c.timer + rand(9, 20);
      }
    }
    if (!busy) {
      if (mouse.inside && mdist < 300 && tr.curiosity > 0.2 && c.state !== "chase") {
        if (Math.random() < tr.curiosity * dt * 2.2) { c.state = "chase"; c.timer = rand(2, 5); }
      } else if (mouse.inside && mdist < 190 && tr.curiosity < -0.2) {
        c.state = "flee"; c.timer = rand(0.8, 1.6);
      }
    }
    if (c.state === "chase" && mouse.inside && mdist < 62) {
      c.state = "nuzzle"; c.timer = rand(1.6, 3.2);
    }

    if (c.state === "romp" && !c.romp) { c.state = "wander"; c.timer = rand(1.5, 3); pickTarget(c); }
    if (!busy && c.foeCool <= 0 && social(c) && rompCount() < Math.max(1, Math.floor(critters.length / 3)) && Math.random() < dt * (0.10 + naughty * 0.22)) {
      const pal = findRival(c, 210);
      if (pal) startRomp(c, pal);
    }

    if (c.timer <= 0) {
      if (c.state === "romp") endRomp(c);
      const last = c.act; c.act = null; c.turnTo = null;
      if (last && last.go) { last.go(); if (c.leap) break ground; }
      if (c.state === "eat" || c.state === "play") { c.target = null; }
      c.chewCard = null;
      const r = Math.random();
      if (c.swimCool <= 0 && c.fed <= 0 && Math.random() < 0.5 && wantSwim(c)) {
        c.swimCool = rand(10, 20);
      } else if (c.swingCool <= 0 && Math.random() < 0.5 && wantSwing(c, 360)) {
        c.swingCool = rand(8, 16);
      } else if (c.foeCool <= 0 && c.state !== "sleep" && Math.random() < 0.30 && rompCount() < Math.max(1, Math.floor(critters.length / 3)) && findRival(c, 420)) {
        startRomp(c, findRival(c, 420));
      } else if (c.state === "idle" || c.state === "sleep" || c.state === "groom" || c.state === "trick") {
        c.state = "wander"; c.timer = rand(1.5, 4.5); pickTarget(c);
      } else if (r < 0.14 * naughty && chewables.length && avoidOn) {
        if (pickChewSpot(c)) {
          const far = Math.hypot(c.tx - c.x, c.ty - c.y);
          c.state = "goChew";
          c.timer = Math.min(16, 2.5 + far / (c.speed * 0.7));
        } else { c.state = "wander"; c.timer = 3; pickTarget(c); }
      } else if (r > 0.76 && critters.filter((o) => o.perch || o.leap || o.state === "goClimb").length < Math.max(2, critters.length * 0.6) && wantClimb(c)) {
        c.foeCool = Math.max(c.foeCool, 6);
      } else if (r < 0.08 + naughty * 0.10 && (c.fed > 0 || tr.energy > 0.7)) {
        c.state = "zoomies"; c.timer = rand(3, 5); pickTarget(c);
      } else if (r < 0.40) {
        startTrick(c, pickOne(tricksOf(c)));
      } else if (r < 0.40 + 0.12 * (1.2 - tr.energy)) {
        c.state = "sleep"; c.timer = rand(6, 11);
      } else if (r < 0.56) {
        c.state = "groom"; c.timer = rand(2.4, 4.2);
      } else if (r < 0.74) {
        c.state = "idle"; c.timer = rand(2.2, 5);
      } else {
        c.state = "wander"; c.timer = rand(1.8, 5); pickTarget(c);
      }
    }

    let wantX = 0, wantY = 0, gas = 0;
    let goalX = 0, goalY = 0, hasGoal = false;

    if (c.state === "wander" || c.state === "goChew" || c.state === "goClimb" || c.state === "goSwim" || c.state === "goSwing") {
      goalX = c.tx; goalY = c.ty; hasGoal = true;
      gas = 1;
      const dist = Math.hypot(c.tx - c.x, c.ty - c.y);
      if (c.state === "goChew") {
        if (dist < 40) { c.state = "chew"; c.timer = rand(1.8, 3.6); c.biteTimer = 0; }
      } else if (c.state === "goClimb") {
        if (dist < 34) { beginClimb(c); break ground; }
      } else if (c.state === "goSwim") {
        if (dist < 40) { plunge(c, c.dive); break ground; }
      } else if (c.state === "goSwing") {
        if (dist < 40) { const s = stage(); if (s && s.swing(c.swingTo) && !critters.some((o) => o.swing && o.swing.id === c.swingTo)) { hopOn(c, c.swingTo); return; } c.state = "wander"; pickTarget(c); }
      } else if (dist < 26) pickTarget(c);
    } else if (c.state === "eat" && c.target) {
      if (props.indexOf(c.target) < 0) { c.target = null; c.state = "wander"; pickTarget(c); }
      else {
        goalX = c.target.x; goalY = c.target.y; hasGoal = true;
        const d = Math.hypot(goalX - c.x, goalY - c.y);
        gas = d > reachOf(c) - 6 ? 1.4 : 0;
        if (d <= reachOf(c)) {
          c.biteTimer -= dt;
          if (c.biteTimer <= 0) {
            c.biteTimer = 0.87;
            c.target.bites -= 1;
            c.mood = Math.max(c.mood, MOOD_EAT);
            c.fed = FED_TIME;
            spawnPuff(c.target.x, c.target.y - 10, TEX_HEART, 2, { size: 13 });
          }
        }
      }
    } else if (c.state === "play" && c.target) {
      if (props.indexOf(c.target) < 0) { c.target = null; c.state = "wander"; pickTarget(c); }
      else {
        goalX = c.target.x; goalY = c.target.y; hasGoal = true;
        const bx = goalX - c.x, by = goalY - c.y;
        const d = Math.hypot(bx, by) || 1;
        gas = d > 150 ? 1.45 : 1.0;
        c.batT = (c.batT || 0) - dt;
        const still = Math.hypot(c.target.vx, c.target.vy) < 210;
        if (c.batT > 0) {
          gas = 0;
          if (c.batT < 0.30 && !c.batted) {
            const v = rand(230, 380), turn = rand(-0.45, 0.45), bat = Math.atan2(by, bx) + turn;
            c.batted = true; c.target.vx = Math.cos(bat) * v; c.target.vy = Math.sin(bat) * v * 0.7;
            c.mood = Math.max(c.mood, 0.8);
            if (Math.random() < 0.4) spawnPuff(c.x, c.y - p.height * 0.8, TEX_HEART, 1, { size: 12 });
          }
        } else if (c.batT > -0.75) gas = 0.25;
        else if (d < reachOf(c) + 4 && still) { c.batT = 0.62; c.batted = false; }
        else if (d < reachOf(c)) gas = 0.3;
      }
    } else if (c.state === "chew") {
      gas = 0;
      c.biteTimer -= dt;
      if (c.biteTimer <= 0) {
        c.biteTimer = 0.42;
        shakeCard(c.chewCard, c.x, c.y - p.height * 0.4);
      }
    } else if (c.state === "chase") {
      goalX = mouse.x; goalY = mouse.y + p.height * 0.4; hasGoal = true;
      gas = mdist > 55 ? 1.25 : 0;
      if (!mouse.inside) { c.state = "wander"; pickTarget(c); }
    } else if (c.state === "nuzzle") {
      goalX = mouse.x; goalY = mouse.y + p.height * 0.35; hasGoal = true;
      gas = mdist > 34 ? 0.7 : 0;
      if (!mouse.inside) { c.state = "wander"; pickTarget(c); }
      if (Math.random() < dt * 3.2) spawnPuff(c.x, c.y - p.height * 0.85, TEX_HEART, 1, { size: 13 });
      c.mood = Math.max(c.mood, MOOD_NUZZLE);
    } else if (c.state === "romp") {
      if (c.go) { goalX = c.go.x; goalY = c.go.y; hasGoal = true; gas = c.go.gas; }
    } else if (c.state === "trick" && c.act) {
      c.x += c.act.dx * dt; c.y += c.act.dy * dt;
    } else if (c.state === "flee") {
      wantX = -dmx; wantY = -dmy;
      gas = 1.55;
    } else if (c.state === "zoomies") {
      goalX = c.tx; goalY = c.ty; hasGoal = true; gas = c.skid > 0 ? 0 : 1.75;
      c.skid = (c.skid || 0) - dt;
      if (Math.hypot(c.tx - c.x, c.ty - c.y) < 70 && !(c.skid > 0)) { c.skid = 0.34; pickTarget(c); spawnPuff(c.x, c.y, TEX_DUST, 2, { size: 13, max: 0.5, vy: 12 }); }
    } else {
      gas = 0;
    }

    if (hasGoal) {
      const wp = steerTo(c, goalX, goalY, dt);
      wantX = (wp ? wp.x : goalX) - c.x;
      wantY = (wp ? wp.y : goalY) - c.y;
    } else {
      c.path = null; c.pathGoal = null;
    }

    const wl = Math.hypot(wantX, wantY) || 1;
    const accel = { x: (wantX / wl) * c.speed * gas, y: (wantY / wl) * c.speed * gas };

    avoid(c, accel);

    const pen = roam();
    if (c.x < pen.l + 22) accel.x += (pen.l + 22 - c.x) * 6;
    if (c.x > pen.r - 22) accel.x -= (c.x - (pen.r - 22)) * 6;
    if (c.y < floorTop() + 10) accel.y += (floorTop() + 10 - c.y) * 6;
    if (c.y > pen.b - 22) accel.y -= (c.y - (pen.b - 22)) * 6;

    const responsiveness = c.state === "flee" ? 6 : c.state === "zoomies" || c.state === "romp" ? 4.6 : 3.4;
    c.vx += (accel.x - c.vx) * Math.min(1, responsiveness * dt);
    c.vy += (accel.y - c.vy) * Math.min(1, responsiveness * dt);
    if (gas === 0) { c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt); }

    const hopping = c.spec.gait === "hop" && c.state !== "trick" ? (c.hop > 0 ? 1.45 : c.land > 0 ? 0.10 : 0.6) : 1;
    c.x += c.vx * dt * hopping;
    c.y += c.vy * dt * hopping;
    c.x = clamp(c.x, pen.l, Math.max(pen.l + 20, pen.r));
    c.y = clamp(c.y, floorTop(), Math.max(floorTop() + 10, pen.b));

    const shore = pool();
    if (shore && !floats(c) && shore.sea(c.x, c.y)) { c.y = Math.min(pen.b, c.y + 190 * dt); c.vy = Math.max(c.vy, 60); if (shore.sea(c.tx, c.ty)) pickTarget(c); }
    c.stuckTimer += dt;
    if (c.stuckTimer >= 1.6) {
      if (gas > 0 && Math.hypot(c.x - c.lastX, c.y - c.lastY) < 12) {
        if (c.target) { c.ignoreProp = c.target; c.ignoreUntil = c.born + 8; }
        c.target = null;
        c.chewCard = null;
        c.state = "wander";
        c.timer = rand(1.5, 3);
        c.vx = 0; c.vy = 0;
        pickTarget(c);
      }
      c.stuckTimer = 0; c.lastX = c.x; c.lastY = c.y;
    }
    }

    const sp = Math.hypot(c.vx, c.vy);

    let faceX = c.vx, faceY = c.vy;
    if (sp < 14) {
      if (c.state === "eat" && c.target) { faceX = c.target.x - c.x; faceY = c.target.y - c.y; }
      else if (c.state === "chew" && c.chewCard) {
        faceX = (c.chewCard.l + c.chewCard.r) / 2 - c.x;
        faceY = (c.chewCard.t + c.chewCard.b) / 2 - c.y;
      } else if ((c.state === "nuzzle" || c.state === "chase") && mouse.inside) { faceX = dmx; faceY = dmy; }
      else { faceX = 0; faceY = 0; }
    }
    if (aloft && !(c.perch || c.leap)) { faceX = c.vx; faceY = 0; }
    if (c.perch || c.leap) { faceX = Math.abs(c.vx) > 4 ? c.vx : 0; faceY = c.state === "climb" ? 0 : 26; if (!faceX && c.perch) { const on = perchById(c.perch.id), lies = on && on.kind === "tree" && (c.rest !== "sit" || c.state === "sleep"); faceX = lies ? (c.side || 1) * 30 : Math.sin(c.born * 0.35) * 16; faceY = lies ? 7 : 26; } }
    let steer = null;
    if (Math.hypot(faceX, faceY) > 3) {
      let target = Math.atan2(-faceX, -faceY / SIN_TILT);
      if (c.spec.gait === "scuttle") target += Math.PI / 2;
      steer = target;
    }
    if (c.state === "romp" && c.eyeOn && !c.go) steer = Math.atan2(-(c.eyeOn.x - c.x), -(c.eyeOn.y - c.y) / SIN_TILT);
    if (c.state === "romp" && c.romp && /settle|cuddle|nap/.test(c.romp.s)) steer = Math.PI - (c.x < (c.romp.a === c ? c.romp.b : c.romp.a).x ? 1 : -1) * 0.30;
    if (c.turnTo != null && (c.state === "trick" || c.state === "romp")) steer = c.turnTo;
    else if (c.state === "trick") steer = null;
    if (c.cling) steer = 0;
    if (steer != null) c.heading += clamp(wrapTurn(steer - c.heading) * (1 - Math.exp(-dt * 6)), -dt * 6.5, dt * 6.5);
    p.yaw.rotation.y = c.heading;

    const swims = c.swim, wet = swims && !swims.jump, onIt = c.perch || c.leap, spotSize = onIt && perchById(onIt.id) ? perchById(onIt.id).size : swims && stage() ? stage().size(c.y) : depthAt(c.y);
    c.size += (spotSize - c.size) * Math.min(1, dt * 8);
    c.hug = (c.hug || 0) + ((c.perch && c.cling ? 1 : 0) - (c.hug || 0)) * (1 - Math.exp(-dt * 7));
    const lean = onIt ? c.slope : 0;
    c.turn += wrapTurn(lean - c.turn) * Math.min(1, dt * 7);
    p.root.rotation.z = c.turn;
    bounceSoft(c, dt);
    p.root.position.set(c.x, -c.y, onIt ? 10000 : p.root.position.z);

    const gait = c.spec.gait, geo = p.geo, stride = sp / (c.speed || 1), T = stance(), t = c.born;
    c.wingPhase += dt * (p.fastWings ? 34 : gait === "flutter" ? 15 : 12);
    if (c.land > 0) c.land -= dt;
    const onFloor = !swims && !onIt && !c.over;
    if (onFloor && gait === "hop" && stride > 0.15 && c.hop <= 0.01 && c.hopV <= 0 && !(c.land > 0) && c.state !== "trick") c.hopV = 118 + Math.min(1.6, stride) * 62;
    if (onFloor && gait === "bounce" && stride > 0.12 && c.hop <= 0.01 && c.hopV <= 0 && !(c.land > 0) && c.state !== "trick") c.hopV = 100 + Math.min(1.6, stride) * 70;
    const flew = c.hop > 0;
    c.hopV -= 620 * dt;
    c.hop += c.hopV * dt;
    if (c.hop <= 0) { if (flew && c.hopV < -60) { c.sqv = Math.max(c.sqv, -c.hopV * 0.009); c.land = stride > 1.2 ? 0.05 : 0.13; } c.hop = 0; c.hopV = 0; }

    let high = p.float + c.hop + (c.over ? c.over / liftOf(c) : 0), roll = 0;
    const joy = Math.min(c.mood, 1.5), asleep = c.state === "sleep";
    c.tailPhase += dt * (2 + Math.min(1.5, stride) * 2 + joy * 4);
    T.ty += Math.sin(c.tailPhase) * (0.14 + Math.min(1, stride) * 0.12 + joy * 0.20); T.tx += beat(t, 0.23) * 0.06 - joy * 0.12;

    if (wet) high = swimPose(c, T, geo, swims, sp, dt);
    else if (swims) { high = p.float * (1 - 0.8 * swims.jump.t) + (c.rise || 0) / liftOf(c); c.arc = Math.cos(swims.jump.t * Math.PI); airPose(c, T, geo); c.arc = null; }
    else if (onIt) perchPose(c, T, geo, sp, dt);
    else {
      gaitPose(c, T, sp, dt);
      const since = c.since, still2 = sp < 14 ? 1 : 0;
      if (c.state === "romp" && c.romp) { if (c.slip > 12) gaitPose(c, T, Math.min(c.speed * 0.7, c.slip), dt); rompPose(c, T, geo); }
      else if (c.state === "trick" && c.act) { const a = c.act; a.t += dt; a.dt = dt; a.dx = a.dy = 0; TRICKS[a.k].pose(c, a, T, geo); if (a.hearts && every(a.t, dt, 0.5, 0.2, 1.6)) spawnPuff(c.x, c.y - p.height * c.size, TEX_HEART, 1, { size: 14 }); }
      else if (asleep) { const k = ss(since / 0.9); lie(T, geo, k); T.hx -= 0.26 * k; T.hz += 0.10 * k; T.eye = 1 - 0.92 * ss(since / 0.7); T.sx += beat(t, 0.27) * 0.025 * k; T.hy += (c.side || 1) * 0.30 * k * geo.neck; T.tx += 0.15; T.ty = (c.side || 1) * 0.5 * k; T.ear -= 0.15 * k; }
      else if (c.state === "groom") groomPose(c, T, geo, since);
      else if (c.state === "idle" || (c.state === "nuzzle" && still2)) {
        const k = ss((since - 0.25) / 0.5) * still2;
        if (c.rest === "sit") sit(T, geo, k); else if (c.rest === "lie") lie(T, geo, k * 0.95);
        if (c.state === "idle") lookAround(c, T, dt);
        T.sx += beat(t, 0.32) * 0.012;
      } else if (c.state === "eat" && c.target && Math.hypot(c.target.x - c.x, c.target.y - c.y) <= reachOf(c)) {
        if (geo.quad && !geo.tall) { T.pit -= 0.16; T.pz = geo.zb; T.f0 += 0.55; T.f1 += 0.35; } else T.pit -= 0.22;
        T.hx -= 0.42 + Math.max(0, beat(t, 1.15)) * 0.16; T.hz += beat(t, 0.55) * 0.07; T.sx += beat(t, 1.15) * 0.014; T.ear += 0.06;
      } else if (c.state === "chew") { T.hx -= 0.20 + beat(t, 1.2) * 0.14; T.hy += beat(t, 0.6) * 0.2; T.pit -= 0.05; }
      else if (c.state === "play" && c.batT > 0) { const k = bell(0.62 - c.batT, 0.62, 0.22, 0.25); crouch(T, geo, bell(0.62 - c.batT, 0.35, 0.12) * 0.8); T.f0 += 1.1 * k; T.hx -= 0.25 * k; T.claw0 += 0.7 * k; T.wing += 0.5 * k; T.pit += geo.quad ? 0.10 * k : -0.25 * k; T.pz = geo.zb; }
      if (c.state === "nuzzle") { T.hz += beat(t, 0.55) * 0.20; T.hx += 0.10 + beat(t, 0.8) * 0.08; T.lean += beat(t, 0.55) * 0.05; T.eye = Math.min(T.eye, 0.35); }
      if (c.skid > 0) { T.pit += 0.14 * ss(c.skid / 0.3); T.f0 += 0.5; T.f1 += 0.5; }
    }
    if (c.mood > 0 && !wet && !onIt && c.state !== "trick" && c.state !== "romp" && c.state !== "eat") { T.lift += Math.abs(beat(t, 1.15)) * 3.6 * Math.min(1, c.mood); T.hx += 0.08 * Math.min(1, c.mood); }
    if (c.startle > 0) { const k = Math.min(1, c.startle); T.ear += 0.35 * k; T.hx += 0.16 * k; T.pit += 0.06 * k; T.eye = 1.12; T.tx -= 0.25 * k; }

    c.blink -= dt;
    if (c.blink < 0.10 && T.eye > 0.3) T.eye = 0.1;
    if (c.blink < -0.05) c.blink = Math.random() < 0.2 ? 0.28 : rand(2, 6);

    wear(c, T, dt);
    p.bob.position.set(0, high + c.pose.lift, 0);
    p.bob.rotation.set(0, 0, roll + c.pose.lean);

    const shrink = clamp(1 - (high - p.float + p.float) / 90, 0.45, 1);
    p.shadow.scale.set(p.foot[0] * shrink, p.foot[1] * shrink, 1);
    p.shadow.rotation.z = c.heading;
    p.shadow.material.opacity = onIt || swims ? 0 : 0.55 * shrink;

    c.pawTimer -= dt;
    if (!REDUCED_MOTION && !onIt && !swims && stride > 0.55 && p.legs.length > 0 && c.pawTimer <= 0) {
      c.pawTimer = 0.16;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: TEX_PAW, transparent: true, opacity: 0.5, depthWrite: false
      }));
      s.scale.set(10, 10, 1);
      s.position.set(c.x + rand(-4, 4), -c.y + 2, c.y * 0.25 - 1);
      scene.add(s);
      puffs.push({ sprite: s, life: 0, max: 1.1, vx: 0, vy: 0, spin: 0, size: 10, fadeOnly: true });
    }

    if (asleep && Math.random() < dt * 0.8) {
      spawnPuff(c.x + 8, c.y - p.height * 0.9, TEX_ZZZ, 1, { size: 14, max: 1.6, vx: 14, vy: 40 });
    }
    if (c.mood > MOOD_PET * 0.4 && Math.random() < dt * 2) {
      spawnPuff(c.x, c.y - p.height * 0.9, TEX_HEART, 1, { size: 12 });
    }
  }

  function updatePetals(dt) {
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.phase += dt * p.sway;
      p.sprite.position.y -= p.vy * dt;
      p.sprite.position.x += (Math.sin(p.phase) * 26 + p.drift) * dt;
      p.sprite.material.rotation += dt * p.sway * 0.8;
      if (p.sprite.position.y < -H - 30) {
        p.sprite.position.y = 30;
        p.sprite.position.x = rand(-40, W + 40);
      }
      if (p.sprite.position.x > W + 50) p.sprite.position.x = -40;
      if (p.sprite.position.x < -50) p.sprite.position.x = W + 40;
    }
  }

  function updatePuffs(dt) {
    for (let i = puffs.length - 1; i >= 0; i--) {
      const f = puffs[i];
      f.life += dt;
      const k = f.life / f.max;
      if (k >= 1) {
        scene.remove(f.sprite);
        f.sprite.material.dispose();
        puffs.splice(i, 1);
        continue;
      }
      if (!f.fadeOnly) {
        f.sprite.position.x += f.vx * dt;
        f.sprite.position.y += f.vy * dt;
        f.sprite.material.rotation += f.spin * dt;
        const s = f.size * (1 + k * 0.4);
        f.sprite.scale.set(s, s, 1);
      }
      f.sprite.material.opacity = (1 - k) * (f.fadeOnly ? 0.5 : 1);
    }
  }

  rafId = requestAnimationFrame(step);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    } else if (!rafId) {
      last = performance.now();
      rafId = requestAnimationFrame(step);
    }
  });

  let dockEl, gridEl, countEl, pauseBtn, tab = "pets", carry = null, shutDock = () => {};

  const LISTS = { pets: SPECIES, food: TREATS, toy: TOYS };
  const LIST_KEYS = Object.keys(LISTS);
  const FACES = SPECIES.concat(TREATS, TOYS).map((s) => s.id);
  const CARRY_NEAR = 8, CARRY_WAIT = 190;
  function portrait(el, id) {
    const i = FACES.indexOf(id);
    el.style.backgroundPosition = (i % 10) / 9 * 100 + "% " + Math.floor(i / 10) / 5 * 100 + "%";
    return el;
  }

  function buildDock(opts) {
    const o = opts || {}, dock = document.createElement("div"), row = document.createElement("div"), panel = document.createElement("div");
    const button = (cls, html) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.innerHTML = html; return b; };
    dock.id = "critter-dock"; dock.className = "critter-dock"; row.className = "critter-row";
    const toggle = button("critter-fab", '<svg class="paw" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="5.4" cy="10.6" rx="2.1" ry="2.8"/><ellipse cx="9.6" cy="6.4" rx="2.1" ry="2.9"/><ellipse cx="14.4" cy="6.4" rx="2.1" ry="2.9"/><ellipse cx="18.6" cy="10.6" rx="2.1" ry="2.8"/><path d="M12 11.4c2.900 0 5.600 3.200 5.600 5.700 0 1.900-1.400 2.900-3 2.900-1 0-1.700-.5-2.600-.5s-1.600.5-2.600.5c-1.600 0-3-1-3-2.900 0-2.500 2.700-5.700 5.600-5.700z"/></svg><span class="critter-fab-label"></span>');
    const bowl = button("critter-bowl js-food", '<i class="pic" aria-hidden="true"></i>'), toybox = button("critter-bowl critter-toybox js-toy", '<i class="pic" aria-hidden="true"></i>');
    toggle.setAttribute("aria-expanded", "false");
    panel.className = "critter-panel"; panel.hidden = true;

    if (o.disabled) {
      panel.innerHTML = '<p class="critter-error"></p>';
      panel.querySelector(".critter-error").textContent = o.disabled;
      toggle.classList.add("is-disabled");
      bowl.hidden = toybox.hidden = true;
    } else {
      panel.innerHTML =
        '<div class="critter-head"><div class="critter-tabs" role="tablist">' + LIST_KEYS.map((k) => '<button type="button" role="tab" class="critter-tab" data-tab="' + k + '"></button>').join("") + "</div>" +
        '<button type="button" class="critter-x">✕</button></div>' +
        '<p class="critter-hint"></p><div class="critter-grid" role="tabpanel"></div>' +
        '<div class="critter-bar"><button type="button" class="critter-btn js-random"></button><button type="button" class="critter-btn js-pause"></button><button type="button" class="critter-btn danger js-clear"></button><span class="critter-count"></span></div>';
    }
    row.append(toggle, bowl, toybox); dock.append(panel, row); document.body.appendChild(dock);
    dockEl = dock;

    const opened = (k) => !panel.hidden && (!k || tab === k);
    const show = (k) => { if (k && k !== tab) { tab = k; fillGrid(); } panel.hidden = false; dock.classList.add("open"); toggle.setAttribute("aria-expanded", "true"); applyDockText(); };
    const close = () => { panel.hidden = true; dock.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); applyDockText(); };
    if (o.disabled) { toggle.addEventListener("click", () => (panel.hidden ? show() : close())); applyDockText(); return; }
    shutDock = close;
    toggle.addEventListener("click", () => (opened("pets") ? close() : show("pets")));

    gridEl = panel.querySelector(".critter-grid"); countEl = panel.querySelector(".critter-count"); pauseBtn = panel.querySelector(".js-pause");
    const tabs = Array.from(panel.querySelectorAll(".critter-tab"));
    tabs.forEach((b, i) => {
      b.addEventListener("click", () => show(b.dataset.tab));
      b.addEventListener("keydown", (e) => { const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!step) return; const next = tabs[(i + step + tabs.length) % tabs.length]; show(next.dataset.tab); next.focus(); });
    });
    fillGrid();

    panel.querySelector(".critter-x").addEventListener("click", close);
    panel.querySelector(".js-clear").addEventListener("click", () => {
      if (tab === "pets") { clearAll(); return; }
      const mine = props.filter((p) => p.kind === tab && !p.held);
      mine.forEach((p) => { spawnPuff(p.x, p.y, TEX_STAR, 2, { size: 11 }); removeProp(p); });
      toast(mine.length ? T().tidied : T().nothing);
    });
    panel.querySelector(".js-random").addEventListener("click", () => { if (tab === "pets") spawnAssorted(randInt(2, 4)); else for (let i = randInt(2, 3); i > 0; i--) release(tab, pickOne(LISTS[tab]).id); });
    pauseBtn.addEventListener("click", () => { running = !running; applyDockText(); });

    [[bowl, "food", "donut"], [toybox, "toy", "yarn"]].forEach((q) => {
      portrait(q[0].firstChild, q[2]);
      carryFrom(q[0], q[1], () => pickOne(LISTS[q[1]]).id, () => (opened(q[1]) ? close() : show(q[1])));
    });
    applyDockText();
  }

  function fillGrid() {
    gridEl.textContent = ""; gridEl.scrollTop = 0;
    LISTS[tab].forEach((s) => {
      const kind = tab, b = document.createElement("button");
      b.type = "button"; b.className = "critter-pick"; b.dataset.id = s.id;
      b.innerHTML = '<i class="pic" aria-hidden="true"></i><span class="n"></span>';
      portrait(b.firstChild, s.id);
      carryFrom(b, kind, () => s.id, () => { if (release(kind, s.id)) { b.classList.add("pop"); setTimeout(() => b.classList.remove("pop"), 260); } });
      gridEl.appendChild(b);
    });
  }

  function release(kind, id) {
    if (kind === "pets") return spawn(id);
    const spot = freePoint() || { x: W / 2, y: H * 0.75 }, made = addProp(kind, spot.x, spot.y, id);
    if (made && kind === "toy") { made.vx = rand(-190, 190); made.vy = rand(-120, 120); }
    return made;
  }

  function carryFrom(btn, kind, choose, tap) {
    let touched = false;
    btn.addEventListener("pointerdown", (e) => {
      if (e.button || carry) return;
      touched = false;
      carry = { btn: btn, kind: kind, id: choose(), x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, pid: e.pointerId, finger: e.pointerType !== "mouse", on: false, made: null, ghost: null, wait: 0 };
      const mine = carry;
      if (kind === "pets") fetchPet(mine.id).catch(() => {});
      if (mine.finger) mine.wait = setTimeout(() => { if (carry === mine && !mine.on) liftUp(mine); }, CARRY_WAIT);
    });
    btn.addEventListener("dragstart", (e) => e.preventDefault());
    btn.addEventListener("contextmenu", (e) => { if (carry) e.preventDefault(); });
    btn.addEventListener("touchmove", (e) => { if (carry && carry.on && e.cancelable) e.preventDefault(); }, { passive: false });
    btn.addEventListener("click", () => { if (touched) { touched = false; return; } tap(); });
    btn.carried = () => { touched = true; setTimeout(() => (touched = false), 60); };
  }

  function liftUp(q) {
    q.on = true;
    q.ghost = document.createElement("div");
    q.ghost.className = "critter-ghost";
    portrait(q.ghost.appendChild(document.createElement("i")), q.id).className = "pic";
    document.body.appendChild(q.ghost);
    q.btn.classList.add("is-dragging"); dockEl.classList.add("is-carrying");
    moveGhost(q);
    if (navigator.vibrate && q.finger) navigator.vibrate(12);
  }
  function moveGhost(q) { if (q.ghost) { q.ghost.style.left = q.x + "px"; q.ghost.style.top = q.y + "px"; } }
  function dropGhost(q) { if (q.ghost) { q.ghost.remove(); q.ghost = null; } }

  function bringOut(q) {
    const made = q.kind === "pets" ? spawn(q.id, q.x, q.y) : addProp(q.kind, q.x, q.y, q.id);
    if (!made) { setDown(q); return; }
    q.made = made;
    takeHold(q.kind === "pets" ? { kind: "critter", critter: made } : { kind: "prop", prop: made }, q.x, q.y);
    const ready = () => { if (!q.ghost) return; if (q.kind !== "pets" || made.parts.skin || made.parts.fail) dropGhost(q); else setTimeout(ready, 40); };
    ready();
  }

  function setDown(q) {
    clearTimeout(q.wait);
    dropGhost(q);
    q.btn.classList.remove("is-dragging"); dockEl.classList.remove("is-carrying");
    if (q.on) q.btn.carried();
    if (q.made && W <= 900) shutDock();
    if (carry === q) carry = null;
  }

  function takeHold(hit, x, y) {
    drag.active = true; drag.moved = true; drag.target = hit;
    drag.sx = drag.lx = x; drag.sy = drag.ly = y; drag.vx = drag.vy = 0; drag.t = performance.now();
    if (hit.kind === "prop") { const p = hit.prop; p.home = midFloor(); p.from = [x, y]; p.held = true; p.x = x; p.y = y; return; }
    const c = hit.critter;
    c.perchWas = null; c.from = { x: x, y: y }; c.home = midFloor(); c.size = depthAt(c.home);
    c.grip = tall(c.parts.geo, 0.8) * liftOf(c) + c.parts.float * liftOf(c); c.gripX = 0;
    c.heading = Math.PI; c.ang = c.av = c.turn = c.fly = c.hop = c.hopV = c.handV = c.holdT = c.shook = c.sway = c.swayV = 0;
    c.handX = x; c.held = true; c.vx = c.vy = 0; c.x = x; c.y = y;
  }

  window.addEventListener("pointermove", (e) => {
    const q = carry;
    if (!q || e.pointerId !== q.pid) return;
    q.x = e.clientX; q.y = e.clientY;
    const far = Math.hypot(q.x - q.sx, q.y - q.sy);
    if (!q.on) {
      if (far < CARRY_NEAR) return;
      if (q.finger && !q.btn.classList.contains("critter-bowl") && Math.abs(q.x - q.sx) < Math.abs(q.y - q.sy)) { clearTimeout(q.wait); return; }
      liftUp(q);
    }
    moveGhost(q);
    if (!q.made) { if (!dockHit(q.x, q.y)) bringOut(q); }
    else if (e.target !== canvas) moveDrag(e);
  }, { passive: true });
  window.addEventListener("pointerup", (e) => { if (carry && e.pointerId === carry.pid) setDown(carry); });
  window.addEventListener("pointercancel", (e) => { if (carry && e.pointerId === carry.pid) setDown(carry); });

  function applyDockText() {
    if (!dockEl) return;
    const t = T(), set = (sel, txt) => { const el = dockEl.querySelector(sel); if (el) el.textContent = txt; };
    set(".critter-fab-label", t.open); set(".js-random", t.random); set(".js-pause", running ? t.pause : t.resume);
    set(".critter-hint", (window.matchMedia("(hover: none)").matches ? t.hold : t.drag) + " " + t.hints[tab]);
    set(".js-clear", tab === "pets" ? t.clear : t.clearSome);
    [["food", ".js-food"], ["toy", ".js-toy"]].forEach((q) => { const b = dockEl.querySelector(q[1]); if (b) { b.title = t.tabs[q[0]]; b.setAttribute("aria-label", t.tabs[q[0]]); b.classList.toggle("is-on", dockEl.classList.contains("open") && tab === q[0]); } });
    const x = dockEl.querySelector(".critter-x"); if (x) x.setAttribute("aria-label", t.close);
    dockEl.querySelectorAll(".critter-tab").forEach((b) => { const on = b.dataset.tab === tab; b.textContent = t.tabs[b.dataset.tab]; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    if (gridEl) gridEl.querySelectorAll(".critter-pick").forEach((b) => { const s = LISTS[tab].find((q) => q.id === b.dataset.id), n = s && (s.name ? pickName(s) : t.things[s.id]); if (n) { b.lastChild.textContent = n; b.title = n; } });
    updateCount();
  }

  function updateCount() {
    thinOut(critters.length);
    if (!countEl) return;
    countEl.textContent = tab === "pets" ? critters.length + "/" + MAX_CRITTERS + " " + T().count : props.filter((p) => p.kind === tab).length + " " + T().pieces;
  }

  buildDock({});

  window.addEventListener("kuju:lang", (e) => {
    if (e.detail && e.detail.lang) lang = e.detail.lang;
    applyDockText();
  });

  if (!REDUCED_MOTION) {
    const opening = shuffled(SPECIES), crowd = W > 900 ? randInt(5, 6) : randInt(3, 4);
    const early = () => opening.slice(0, crowd).forEach((s) => { if (RIGS[s.id]) fetchPet(s.id).catch(() => {}); });
    if (window.KUJU_STAGE) addEventListener("kuju:pictures", early, { once: true }); else early();
    const since = performance.now(), begin = () => {
      const root = document.documentElement.classList;
      if (!root.contains("live") && !root.contains("flat") && performance.now() - since < 9000) return void setTimeout(begin, 150);
      spawnAssorted(stage() ? crowd : Math.min(crowd, randInt(3, 4)), opening);
      readPerches();
      const boards = shuffled(perches.filter((p) => p.kind === "top")), tree = perches.filter((p) => p.kind === "tree");
      const able = critters.filter((c) => c.spec.gait !== "float");
      if (boards[0] && able[0]) settle(able[0], boards[0], boards[0].len * rand(0.35, 0.65));
      if (tree.length && able[1]) { const t = pickOne(tree); settle(able[1], t, rand(t.start, t.reach)); }
    };
    setTimeout(begin, 700);
  }

  window.KUJU_CRITTERS = {
    spawn: spawn,
    clear: clearAll,
    assorted: spawnAssorted,
    feed: (x, y, id) => addProp("food", x != null ? x : W / 2, y != null ? y : H * 0.75, id),
    toy: (x, y, id) => addProp("toy", x != null ? x : W / 2, y != null ? y : H * 0.7, id),
    species: SPECIES.map((s) => s.id),
    treats: TREATS.map((t) => t.id),
    toys: TOYS.map((t) => t.id),
    _debugList: () => critters,
    _debugPerches: () => perches,
    climb: (i) => wantClimb(critters[i || 0]),
    _debugSpecies: () => critters.map((c) => c.spec.id),
    _debugVariants: () => critters.map((c) => c.spec.id + "/" + (c.variant ? c.variant.id : "-")),
    _debugProps: () => props.slice(),
    _debugStates: () => critters.map((c) => c.state),
    _debugPairs: () => critters.map((c) => ({ state: c.state, play: c.romp ? c.romp.k + "/" + c.romp.s : c.act ? c.act.k : "" }))
  };
})();
