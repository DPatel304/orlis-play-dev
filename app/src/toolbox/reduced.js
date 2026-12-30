/* Does the operating system ask for less motion (prefers-reduced-motion)? The ambient motion honours it (Home's art drift and tile bob, Cubo's idle faces, the wardrobe's breathing); Orlis's own
   transitions do not, on purpose (toolbox/motion.js, decision 0095: they play whatever the operating system says and have a switch of their own, Calmer motion). */
export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
