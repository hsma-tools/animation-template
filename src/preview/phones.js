// The phones the preview's Phone view can show (P). Preview only: nothing here touches a render.
// w × h is the screen in CSS points, upright, and inches its diagonal. top and bottom are what the system keeps for
// itself (status bar, camera cut-out, home bar). bezel is the body around the screen, in points: [sides, ends].
// cutout is 'island', 'punch' or null.

export const phones = {
  'small-android': { label: 'Small Android', w: 360, h: 800, inches: 6.5, top: 24, bottom: 16, bezel: [10, 12], radius: 28, cutout: 'punch' },
  'iphone-se': { label: 'iPhone SE', w: 375, h: 667, inches: 4.7, top: 20, bottom: 0, bezel: [22, 96], radius: 0, cutout: null },
  iphone: { label: 'iPhone 15/16', w: 393, h: 852, inches: 6.1, top: 59, bottom: 34, bezel: [12, 12], radius: 55, cutout: 'island' },
  'iphone-max': { label: 'iPhone Pro Max', w: 430, h: 932, inches: 6.7, top: 59, bottom: 34, bezel: [12, 12], radius: 55, cutout: 'island' },
  pixel: { label: 'Pixel 8', w: 412, h: 915, inches: 6.2, top: 24, bottom: 16, bezel: [10, 12], radius: 36, cutout: 'punch' },
};
