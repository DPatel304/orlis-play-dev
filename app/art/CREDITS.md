# Art credits

One line per picture the app ships that was not drawn in code. Tool, model, licence, date, and who cleaned it up.

## AI art pilot (2026-12-10): app/src/art/pilot/

Made with ComfyUI on the owner's PC (Stability Matrix install), model Juggernaut XL Ragnarok (an SDXL fine-tune, published under
the CreativeML Open RAIL++-M licence, which allows commercial use of outputs: **confirm on the model's page before anything ships
switched on**). Text prompts, some started from a rough drawn layout (img2img). Seeds, samplers and prompts: `art/pilot/log.jsonl`
(the last entry for a file is the one used). Cleaned up by Claude with `art/pilot/clean.py`: the colour-key fringe pulled in, trimmed,
resized, WebP; the squirrel's ground shadow and the basket's white rim band taken out; stray red dots painted out of the backdrop's sky;
`orchard-backdrop@autumn` is `orchard-backdrop` with its greens remapped by lightness onto palette autumn colours (rust, amber, straw).

| File | From | Notes |
|---|---|---|
| apple@red, apple@golden, apple@orange | ComfyUI, tries 1, 3, 3 | pink cheeks the prompt asked against |
| basket-back, basket-front | tries 2, 4 | flat rather than woven |
| squirrel-run, squirrel-sit | tries 4, 1 | |
| bluebird-fly | try 4 | front-on, not side-on |
| butterfly | try 1 | |
| cloud-1, cloud-2 | tries 3, 2 | not used yet (the backdrop has its own clouds) |
| leaf, leaf-pile | tries 1, 3 | grey, tinted in the game |
| orchard-backdrop, orchard-backdrop@autumn | try 1 | |
| canopy-and-trunks | try 1 | |
