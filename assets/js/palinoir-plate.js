/* A seeded, illustrative social graph. The wave follows actual shortest-hop
   distances from an intervention, not an economic or contagion prediction. */
(function (root) {
  'use strict';
  function graph(R) {
    const centers = [[-.66,-.13],[-.38,-.55],[.13,-.57],[.65,-.27],[.58,.4],[.05,.49],[-.51,.49]];
    const nodes = [], edges = [], adj = [];
    const count = 27;
    centers.forEach(([cx,cy],group) => {
      for(let k=0;k<count;k++){
        const a=R()*Math.PI*2, r=Math.sqrt(R())*.205;
        nodes.push({x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),group,phase:R()*6.28});
        adj.push([]);
      }
    });
    function link(a,b){
      if(a===b||adj[a].includes(b))return;
      edges.push([a,b]);adj[a].push(b);adj[b].push(a);
    }
    nodes.forEach((n,i)=>{
      const start=n.group*count;
      if(i>start)link(i,i-1); // connected within each cluster, even for an unlucky seed
      const near=nodes.map((m,j)=>[j,(n.x-m.x)**2+(n.y-m.y)**2])
        .filter(([j])=>j!==i&&nodes[j].group===n.group).sort((a,b)=>a[1]-b[1]);
      near.slice(0,3+(R()<.38?1:0)).forEach(([j])=>link(i,j));
    });
    for(let g=0;g<centers.length;g++){
      const h=(g+1)%centers.length;
      const pairs=[];
      for(let a=g*count;a<(g+1)*count;a++)for(let b=h*count;b<(h+1)*count;b++)
        pairs.push([a,b,(nodes[a].x-nodes[b].x)**2+(nodes[a].y-nodes[b].y)**2]);
      pairs.sort((a,b)=>a[2]-b[2]);link(pairs[0][0],pairs[0][1]);
      const alternate=pairs.find(p=>p[0]!==pairs[0][0]&&p[1]!==pairs[0][1]);link(alternate[0],alternate[1]);
    }
    link(2*count+8,5*count+13);
    return {nodes,edges,adj};
  }
  function hops(adj,source){
    const d=Array(adj.length).fill(-1),q=[source];d[source]=0;
    for(let i=0;i<q.length;i++)for(const j of adj[q[i]])if(d[j]<0){d[j]=d[q[i]]+1;q.push(j);}
    return d;
  }
  function artist(ctx,W,H,R){
    const {nodes,edges,adj}=graph(R);
    const scale=Math.min(W*.54,H*.58), cx=W*.5,cy=H*.49;
    const sourceList=[8,81,151,35,119,175];
    let cycle=0,t=0,source=sourceList[0],dist=hops(adj,source),max=Math.max(...dist);
    const pos=nodes.map(n=>[cx+n.x*scale,cy+n.y*scale]);
    const radius=nodes.map((_,i)=>Math.max(1.7,Math.min(5.3,(1.4+Math.sqrt(adj[i].length)*.85)*Math.max(.7,Math.min(1.1,W/920)))));
    const gradients=nodes.map((_,i)=>[false,true].map(active=>{
      const [x,y]=pos[i],r=radius[i],g=ctx.createRadialGradient(x-r*.32,y-r*.4,.1,x,y,r*1.1);
      g.addColorStop(0,active?'#ffe6e6':'#ffffff');g.addColorStop(.55,active?'#ea4958':'#c6cbd1');g.addColorStop(1,active?'#811222':'#565d66');return g;
    }));
    function line(a,b){ctx.beginPath();ctx.moveTo(pos[a][0],pos[a][1]);ctx.lineTo(pos[b][0],pos[b][1]);ctx.stroke();}
    function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);}
    function draw(){
      ctx.fillStyle='#0a0a0c';ctx.fillRect(0,0,W,H);
      // Subtle measured field. Coordinates are illustrative layout units.
      ctx.strokeStyle='rgba(190,196,204,.065)';ctx.lineWidth=.6;
      const unit=Math.max(32,scale*.13);
      ctx.beginPath();
      for(let x=cx%unit;x<W;x+=unit){ctx.moveTo(x,0);ctx.lineTo(x,H);}
      for(let y=cy%unit;y<H;y+=unit){ctx.moveTo(0,y);ctx.lineTo(W,y);}
      ctx.stroke();
      const wave=t/.48-1;
      ctx.lineWidth=.75;
      for(const [a,b] of edges){ctx.strokeStyle=nodes[a].group===nodes[b].group?'rgba(210,215,220,.19)':'rgba(220,225,230,.38)';line(a,b);}
      for(const [a,b] of edges){
        if(Math.abs(dist[a]-dist[b])!==1)continue;
        const low=dist[a]<dist[b]?a:b, high=low===a?b:a;
        const f=wave-dist[low];
        if(f>=0&&f<1){
          const [x,y]=pos[low], [xx,yy]=pos[high];
          ctx.strokeStyle='rgba(230,52,66,.85)';ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(xx-x)*f,y+(yy-y)*f);ctx.stroke();
        }
      }
      nodes.forEach((n,i)=>{
        const [x,y]=pos[i],a=wave-dist[i],active=a>=0&&a<2.1, r=radius[i];
        if(active){ctx.strokeStyle='rgba(233,43,59,'+Math.max(0,.70*(1-a/2.1))+')';ctx.lineWidth=1;circle(x,y,r+3+5*a);ctx.stroke();}
        ctx.fillStyle=gradients[i][active?1:0];circle(x,y,r);ctx.fill();
      });
      const [x,y]=pos[source];ctx.strokeStyle='#ed4353';ctx.lineWidth=1.5;circle(x,y,radius[source]+6);ctx.stroke();
    }
    draw();
    return {fps:24,frame(dt){t+=dt/1000;if(t>(max+3)*.48+1.5){cycle=(cycle+1)%sourceList.length;source=sourceList[cycle];dist=hops(adj,source);max=Math.max(...dist);t=0;}draw();}};
  }
  root.PalinoirPlate={graph,hops,artist};
})(typeof window==='undefined'?globalThis:window);
