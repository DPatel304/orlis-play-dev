cd $(dirname "$0") && python3 -c "
h=open('head.js').read().replace(\"'../orlis-play-dev/app/src/\",\"'../../../app/src/\")
h=h.replace(\"new THREE.Fog(col('sky.horizon'), 120, 420)\",\"new THREE.Fog(col('sky.horizon'), 220, 1100)\").replace('SphereGeometry(800,','SphereGeometry(1500,').replace('/ 800,','/ 1500,')
h=h.replace('left: -60, right: 60, top: 60, bottom: -60','left: -75, right: 75, top: 75, bottom: -75')
open('main.js','w').write(h+open('land.js').read()+open('treb.js').read()+open('town.js').read()+open('tail.js').read())
" && NODE_PATH=/home/user/orlis-play-dev/app/node_modules:/home/user/ttspike/node_modules /home/user/orlis-play-dev/app/node_modules/.bin/esbuild main.js --bundle --format=iife --outfile=bundle.js --log-level=error
