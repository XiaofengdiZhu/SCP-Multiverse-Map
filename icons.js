const paths={
 about:'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M12 11V17M12 7V7.5',
 settings:'M3 6H7 M11 6H21 M3 12H14 M18 12H21 M3 18H5 M9 18H21 M11 6a2 2 0 1 1-4 0a2 2 0 1 1 4 0 M18 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0 M9 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
 sound:'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 6Q25 12 19 18',
 mute:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15 M21 10L16 15',
 close:'M6 6L18 18M6 18L18 6',
 back:'M10 6L4 12L10 18M4 12H20',
 forward:'M14 6L20 12L14 18M4 12H20',
 left:'M15 6L9 12L15 18',
 right:'M9 6L15 12L9 18',
 search:'M17 10.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0M16 16L21 21',
 home:'M9 4H4V9M15 4H20V9M4 15V20H9M15 20H20V15M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 orbit:'M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0M6 12C-6 26 22 13 22 6C22 4 18 5 15 6',
 fly:'M3 10L21 3L14 21L11 13Z M11 13L21 3',
 play:'M6 4L20 12L6 20Z',stop:'M6 6H18V18H6Z',
 bookmark:'M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z',
 link:'M14 4H20V10 M20 4L10 14 M10 5H4V20H19V14',
 share:'M10 14Q7 11 11 7L14 4C18 0 24 6 20 10L17 13 M14 10Q17 13 13 17L10 20C6 24 0 18 4 14L7 11',
 check:'M4 12L10 18L20 6',
 plus:'M5 12H19M12 5V19',minus:'M5 12H19',
 layers:'M2 8L12 3L22 8L12 13Z M2 12L12 17L22 12M2 16L12 21L22 16'
}
const icons=new Map()
export function icon(g,id,x,y,size,color,fill=false){
 if(!icons.has(id))icons.set(id,new Path2D(paths[id]))
 g.save()
 g.translate(x-size/2,y-size/2);g.scale(size/24,size/24)
 g.strokeStyle=g.fillStyle=color;g.lineWidth=1.75;g.lineCap=g.lineJoin='round'
 if(fill)g.fill(icons.get(id))
 g.stroke(icons.get(id));g.restore()
}
