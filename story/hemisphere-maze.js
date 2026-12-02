// Two independent, solvable hemispheres sharing one visual entry.
const cols=21,rows=25,cells=[];let seed=9127;
const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const point=(x,y)=>[(x-cols/2)/10,(y-rows/2)/12];
for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
 const [nx,ny]=point(x+.5,y+.5);
 cells.push({x,y,side:x<10?-1:1,valid:x!==10&&(nx/.95)**2+(ny/1.02)**2<1,seen:false,w:[1,1,1,1]});
}
const at=(x,y)=>cells[y*cols+x];
function nearest(x,y,side){return cells.filter(c=>c.valid&&c.side===side).sort((a,b)=>(a.x-x)**2+(a.y-y)**2-((b.x-x)**2+(b.y-y)**2))[0];}
const starts=[nearest(9,23,-1),nearest(11,23,1)];
for(const start of starts){
 const stack=[start];start.seen=true;
 while(stack.length){const c=stack.at(-1),choices=[];
  [[0,-1,0,2],[1,0,1,3],[0,1,2,0],[-1,0,3,1]].forEach(([dx,dy,d,o])=>{if(c.x+dx<0||c.x+dx>=cols||c.y+dy<0||c.y+dy>=rows)return;const n=at(c.x+dx,c.y+dy);if(n.valid&&n.side===c.side&&!n.seen)choices.push([n,d,o]);});
  if(!choices.length){stack.pop();continue;}const [n,d,o]=choices[Math.floor(random()*choices.length)];c.w[d]=0;n.w[o]=0;n.seen=true;stack.push(n);
 }
}
function route(side,x,y){
 const start=starts[side<0?0:1],target=nearest(x,y,side),parents=new Map([[start,null]]),queue=[start];
 while(queue.length){const c=queue.shift();if(c===target)break;
  [[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]].forEach(([dx,dy,d])=>{if(c.w[d])return;const n=at(c.x+dx,c.y+dy);if(n?.valid&&!parents.has(n)){parents.set(n,c);queue.push(n);}});
 }
 const result=[];let c=target;while(c){result.unshift(point(c.x+.5,c.y+.5));c=parents.get(c);}return result;
}
const walls=[];
for(const start of starts)start.w[2]=0;
nearest(5,2,-1).w[0]=0;nearest(15,2,1).w[0]=0;nearest(19,12,1).w[1]=0;
for(const c of cells){if(!c.valid)continue;
 if(c.w[0])walls.push([...point(c.x,c.y),...point(c.x+1,c.y)]);
 if(c.w[3])walls.push([...point(c.x,c.y),...point(c.x,c.y+1)]);
 if(c.w[1]&&(!at(c.x+1,c.y)?.valid||c.x===9))walls.push([...point(c.x+1,c.y),...point(c.x+1,c.y+1)]);
 if(c.w[2]&&!at(c.x,c.y+1)?.valid)walls.push([...point(c.x,c.y+1),...point(c.x+1,c.y+1)]);
}
const floor=[],outline=[];
for(const c of cells){if(!c.valid)continue;
 floor.push({side:c.side,bounds:[...point(c.x,c.y),...point(c.x+1,c.y+1)]});
 const corners=[point(c.x,c.y),point(c.x+1,c.y),point(c.x+1,c.y+1),point(c.x,c.y+1)];
 [[0,-1],[1,0],[0,1],[-1,0]].forEach(([dx,dy],i)=>{
  if(!at(c.x+dx,c.y+dy)?.valid)outline.push([...corners[i],...corners[(i+1)%4]]);
 });
}
export const hemisphereMaze={walls,floor,outline,routes:[route(-1,5,2),route(1,15,2),route(1,19,12),route(1,15,17)]};
