// One low-res matte per viewport. Draw once, even with motion turned off.
(() => {
  const canvas = document.querySelector('#valley');
  if (!canvas) return;
  const c = canvas.getContext('2d');
  if (!c) return;
  let seed, W, H;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296}
  const int=Math.floor;
  function block(x,y,w,h,col){
    c.fillStyle=col;c.fillRect(int(x),int(y),Math.ceil(w),Math.ceil(h));
  }
  function sky(y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach(([p,col])=>g.addColorStop(p,col));
    block(0,y,W,h,g);
  }
  function pine(x,y,h,col,shine){
    block(x,y-h,1,h,col);
    let width=0;
    for(let r=2;r<h*.92;r++){
      width=Math.max(0,Math.min(r*.16,Math.max(r*.056,width+rand()*.94-(rand()<.18?2.35:0))));
      const n=int(width),l=int(n*(.65+.55*rand())),right=int(n*(.65+.6*rand()));
      block(x-l,y-h+r,1+l+right,1,col);
      if(shine && rand()<.65)block(x+(x<W*.56?right:-l),y-h+r,1,1,shine);
    }
  }
  function ridge(base,amp,k,shade,light,trees=0){
    const field = [];
    let rough=0;
    for(let x=0;x<W;x++){
      const u=x/W;
      rough=rough*.93+(rand()-.48)*1.6;
      const rise=amp*(u<.54?.48:1)*Math.pow(Math.min(1,Math.abs(u-.56)*1.95),1.5);
      const wave= Math.cos(u*18+k)*.32+Math.cos(u*35+k*2)*.16+Math.sin(u*76+k)*.045;
      field.push(int(H*base-rise-wave*(amp*(u<.55?.2:.42)+5)+rough));
    }
    for(let x=0;x<W;x++){
      const y=field[x];
      block(x,y,1,H-y,shade);
      if(light){
        let slope=field[Math.max(0,x-4)]-y;
        if(x<W*.56)slope=-slope;
        if(slope>0)block(x,y,1,1+rand()*slope*1.3,light);
      }
      if(trees && rand()<.63)pine(x,y+2,int(3+Math.pow(rand(),3)*trees*(.28+Math.abs(x/W-.56)*1.55)),shade,light);
    }
    return field;
  }
  function cloud(x,y,w,h){
    for(let j=0;j<16;j++){
      const s=rand(),dx=s*w,dy=(.15+Math.sin(s*Math.PI)*.85)*h*rand();
      const width=w*(.09+rand()*.33);
      block(x+dx,y-dy,width,dy+1,'#fff2ff');
      block(x+dx,y-dy,width,1,'#fffdf1');
      block(x+dx,y+rand()*2,width,1,'#f9d4fb');
    }
    for(let i=0;i<5;i++)block(x+w*rand(),y+4+rand()*6,rand()*w*.4,1,'#fff8ef');
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (w === 0 || h === 0) return;
    W=Math.max(220,Math.min(860,Math.round(w/2.5)));H=Math.round(W*h/w);
    if(!H||canvas.width===W&&canvas.height===H)return;
    canvas.width=W;canvas.height=H;seed=812;
    sky(0,H,[[0,'#84b8ff'],[.3,'#a7c7ff'],[.49,'#ccc7ff'],[.61,'#ecc6f7'],[.72,'#ffbad8'],[.79,'#ffbea2'],[1,'#4a337d']]);
    const dusk=c.createRadialGradient(.58*W,.79*H,0,.58*W,.79*H,W*.37);
    dusk.addColorStop(0,'#ffebafbd');dusk.addColorStop(.4,'#f499ad65');dusk.addColorStop(1,'#ac63ec00');
    block(0,0,W,H,dusk);
    for(let i=0;i<W*H/420;i++){
      const x=int(rand()*W),y=int(rand()*H*.71);
      c.globalAlpha=.14+rand()*.66;
      block(x,y,1,1,'#ffffff');
      if(rand()<.044){block(x-1,y,3,1,'#fffbe8');block(x,y-1,1,3,'#ffffff');}
    }
    c.globalAlpha=.66;
    for(let i=0;i<14;i++)cloud((.43+rand()*.57)*W,H*((w<=720?.82:.62)+rand()*.11),8+rand()*30,1+rand()*4);
    cloud(-W*.04,H*.385,W*.086,H*.043);
    cloud(W*.84,H*.39,W*.19,H*.076);
    cloud(W*.72,H*(w<=720?.83:.64),W*.16,H*.028);
    cloud(W*.39,H*(w<=720?.85:.706),W*.12,H*.021);
    c.globalAlpha=1;
    // Keep the controls in the open sky on narrow screens.
    const terrain = w <= 720 ? .49 : h < 870 ? .83 : 1;
    c.save();
    c.translate(0,H*(1-terrain));
    c.scale(1,terrain);
    const y=int(H*.81);
    // Sunset is drawn in the same pixel grid as the ridge and lake.
    const sx=int(W*.546), sy=int(H*.761), radius=Math.max(8,Math.min(H*.069,W*.058));
    const light = c.createRadialGradient(sx,sy,radius*.6,sx,sy,radius*3.8);
    light.addColorStop(0,'#fffccc');
    light.addColorStop(.4,'#ffe89c6e');
    light.addColorStop(1,'#ffda8900');
    block(0,0,W,H,light);
    for(let j=-int(radius);j<=radius;j++){
      const half=int(Math.sqrt(radius*radius-j*j));
      if(j>radius*.05 && j%5===0) continue;
      block(sx-half,sy+j,2*half,1,j<0?'#fffde2':'#fff3b2');
    }
    ridge(.778,H*.14,3,'#d089cf','#ffc2c3');
    ridge(.802,H*.17,8,'#a776df','#c477bc');
    ridge(.823,H*.19,4,'#7752bf','#b592e9',7);
    sky(y,H-y,[[0,'#fba6af'],[.18,'#a068bc'],[.6,'#543884'],[1,'#443393']]);
    for(let i=0;i<W*2;i++){
      const u=rand(),x=rand()*W;
      const glint=Math.abs(x/W-.56)<(.02+rand()*.08+u*.07);
      c.globalAlpha=rand()*.8;
      block(x,y+u*(H-y),1+rand()*10,1,glint?'#ffe3b2':rand()<.5?'#f0a4e9':'#522e83');
    }
    c.globalAlpha=1;
    for (let i=0;i<54;i++) {
      const u=rand(), width=radius*(.25+rand()*.82);
      c.globalAlpha=(.7-.45*u)*rand();
      block(sx+(rand()-.5)*radius*(.8+u*3)-width/2,y+u*H*.145,width,1,'#ffedac');
    }
    c.globalAlpha=1;
    function bank(base,rise,k,shade,lit,size){
      for(let x=0;x<W;x++){
        const t=x/W,edge=Math.abs(t-.55)*(t<.55?1.47:2);
        const horizon=int(H*(base-rise*edge*edge+.013*Math.sin(t*24+k)+.019*Math.cos(t*11+k)));
        block(x,horizon,1,H,shade);
        if(rand()<.59&&edge>.29)pine(x,horizon+2,(.14+rand()**3)*size*(edge**1.6),shade,lit);
      }
    }
    bank(.933,.24,1,'#583e9b','#9c6ecc',H*.10);
    bank(.985,.27,6,'#413085','#684bbb',H*.166);
    bank(1.023,.212,4,'#30216d','#54389c',H*.20);
    for(let i=0;i<12;i++){
      const x=rand()*.068;
      pine((i%2?1-x:x)*W,H*.94,(.14+rand()*(i%2?.25:.125))*H,'#241956','#45337b');
    }
    bank(1.03,.127,0,'#21164e',null,H*.18);
    for(let i=0;i<70;i++){
      const x=rand()*W;
      c.globalAlpha=.3+.7*rand();
      if(Math.abs(x/W-.55)>.23)block(x,H*(.77+.19*rand()),1,1,'#ffc586');
    }
    c.globalAlpha=1;
    c.restore();
  }
  draw();
  let timer;
  new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(draw,110)}).observe(canvas);
})();
