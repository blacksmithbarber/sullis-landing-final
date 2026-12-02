import {hemisphereMaze as maze} from './hemisphere-maze.js';

// One raised-wall material follows the same maze coordinates from brain to card.
// The shallow extrusion preserves a readable top view and the solvable routes.
const palettes={
 '-1':{floor:'#16141b',floorEnd:'#100f18',face:'#49291f',side:'#302027',cap:'#bd7955',edge:'#ebae85'},
 '1':{floor:'#161526',floorEnd:'#10111e',face:'#37304f',side:'#26243d',cap:'#9684be',edge:'#d2bdeb'}
};

export function paintMazeMaterial(ctx,{project,scale,alpha=1,depth=1,side=0,foundation=1}){
 if(alpha<=0)return;
 const height=.075*depth,width=Math.max(.8,scale*.010);
 ctx.save();ctx.globalAlpha*=alpha;ctx.lineJoin='round';ctx.lineCap='round';
 for(const half of side?[side]:[-1,1]){
  const palette=palettes[half],walls=maze.walls.filter(w=>Math.sign(w[0]+w[2])===half);
  if(foundation>0){
   const floor=new Path2D();
   for(const tile of maze.floor){if(tile.side!==half)continue;
    const [x,y,xx,yy]=tile.bounds,points=[[x,y],[xx,y],[xx,yy],[x,yy]].map(project);
    floor.moveTo(...points[0]);for(const p of points.slice(1))floor.lineTo(...p);floor.closePath();
   }
   ctx.save();ctx.globalAlpha*=foundation*.5;ctx.shadowColor='#02040c18';ctx.shadowBlur=scale*.025;ctx.shadowOffsetY=height*scale*.15;
   ctx.fillStyle=palette.floorEnd;ctx.fill(floor);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
   const center=project([half*.5,0]),gradient=ctx.createLinearGradient(center[0],center[1]-scale,center[0],center[1]+scale);
   gradient.addColorStop(0,palette.floor);gradient.addColorStop(1,palette.floorEnd);ctx.fillStyle=gradient;ctx.fill(floor);
   ctx.strokeStyle=palette.side;ctx.lineWidth=width*.8;ctx.beginPath();
   for(const wall of maze.outline.filter(w=>Math.sign(w[0]+w[2])===half)){ctx.moveTo(...project(wall.slice(0,2)));ctx.lineTo(...project(wall.slice(2)));}ctx.stroke();ctx.restore();
  }
  const shadow=new Path2D(),faces=[new Path2D(),new Path2D()],tops=[new Path2D(),new Path2D()];
  for(const [x,y,xx,yy]of walls){
   const a=project([x,y]),b=project([xx,yy]),u=project([x,y,height]),v=project([xx,yy,height]),axis=x===xx?1:0;
   shadow.moveTo(...a);shadow.lineTo(...b);
   faces[axis].moveTo(...a);faces[axis].lineTo(...b);faces[axis].lineTo(...v);faces[axis].lineTo(...u);faces[axis].closePath();
   tops[axis].moveTo(...u);tops[axis].lineTo(...v);
  }
  ctx.save();ctx.strokeStyle='#03050b12';ctx.lineWidth=width+height*scale*.15;ctx.shadowColor='#02030b10';ctx.shadowBlur=height*scale*.2;ctx.stroke(shadow);ctx.restore();
  ctx.save();ctx.globalAlpha*=.46;
  ctx.fillStyle=palette.face;ctx.fill(faces[0]);ctx.fillStyle=palette.side;ctx.fill(faces[1]);
  ctx.lineWidth=width;ctx.strokeStyle=palette.cap;ctx.stroke(tops[0]);ctx.stroke(tops[1]);
  // A fine lit bevel, rather than a broad neon stroke, gives each wall its edge.
  ctx.save();ctx.globalAlpha*=.65;ctx.translate(-width*.16,-width*.24);ctx.strokeStyle=palette.edge;ctx.lineWidth=Math.max(.45,width*.3);ctx.stroke(tops[0]);ctx.stroke(tops[1]);ctx.restore();
  ctx.restore();
 }
 ctx.restore();
}
