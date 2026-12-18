/* Trazo — Sistema modular de decoraciones vectoriales originales
 * Soporta variantes dedicadas: color, bw (contorno elegante), inkSaver, coloring, minimal
 */
(function (root) {
  function paletteForMode(mode) {
    if (mode === 'bw') {
      return { stroke: '#2B2B2B', fill1: 'none', fill2: 'none', accent: '#2B2B2B', sw: 0.34, opacity: 0.96, frame: '#444444', softBg: 'none' };
    }
    if (mode === 'inkSaver') {
      return { stroke: '#888888', fill1: 'none', fill2: 'none', accent: '#888888', sw: 0.23, opacity: 0.68, frame: '#BBBBBB', softBg: 'none' };
    }
    if (mode === 'coloring') {
      return { stroke: '#222222', fill1: '#FFFFFF', fill2: '#FFFFFF', accent: '#222222', sw: 0.36, opacity: 1, frame: '#333333', softBg: 'none' };
    }
    if (mode === 'minimal') {
      return { stroke: 'none', fill1: 'none', fill2: 'none', accent: 'none', sw: 0, opacity: 0, frame: 'none', softBg: 'none' };
    }
    // color
    return { stroke: '#3D7A68', fill1: '#F9E6C3', fill2: '#DDF0E8', accent: '#D96B4F', sw: 0.36, opacity: 1, frame: '#C9DDD4', softBg: '#F6FBF9' };
  }

  /* Original, print-friendly illustrations. Every colored area is a closed
     contour; the same small set of primitives is rendered by SVG and PDF. */
  function motifSvg(theme, idx, cx, cy, sizeMm, mode) {
    if(theme==='none'||mode==='minimal')return '';
    const p=paletteForMode(mode),sc=sizeMm/20,col=mode==='color',st=col?'#405653':p.stroke;
    const sw=Math.min(p.sw/sc,.78).toFixed(2);
    const f=color=>col?color:'#FFFFFF';
    const path=(d,fill='none',stroke=st,width=sw)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const circle=(x,y,r,fill,stroke=st)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const el=(x,y,rx,ry,fill,stroke=st)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const poly=(points,fill)=>path('M '+points.trim().split(/\s+/).join(' L ')+' Z',fill);
    const rect=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${st}" stroke-width="${sw}"/>`;
    const eye=(x,y,r=.65)=>circle(x,y,r,st,'none');
    const cheeks=(x,y)=>el(x,y,1.15,.64,col?'#F3A8A3':'#FFFFFF',col?'none':st);
    const smile=(x,y)=>path(`M ${x-1.2},${y} Q ${x},${y+1.4} ${x+1.2},${y}`);
    const star=(color='#F8D16D')=>poly('0,-9 2.6,-3 9,-2.6 4,2.1 5.5,8 0,4.7 -5.5,8 -4,2.1 -9,-2.6 -2.6,-3',f(color));
    const sun=()=>circle(0,0,5,f('#FFD16B'))+path('M 0,-9 V -7 M 0,7 V 9 M -9,0 H -7 M 7,0 H 9 M -6.4,-6.4 L -5,-5 M 5,5 L 6.4,6.4 M -6.4,6.4 L -5,5 M 5,-5 L 6.4,-6.4')+eye(-1.8,-.5)+eye(1.8,-.5)+smile(0,1);
    const cloud=()=>path('M -6,6 C -10,6 -10,0 -6,-1 C -6,-6 -1,-8 2,-4 C 6,-6 9,-3 8,1 C 11,3 8,6 5,6 Z',f('#DCEBF5'))+eye(-2,2)+eye(2,2)+smile(0,3);
    const heart=()=>path('M 0,8 C -3,5 -10,0 -8,-5 C -6,-8 -2,-8 0,-4 C 2,-8 6,-8 8,-5 C 10,0 3,5 0,8 Z',f('#F4A5B7'));
    const variants={
      stars:[
        ()=>star()+eye(-1.5,-.5)+eye(1.5,-.5)+smile(0,1.5),
        ()=>circle(0,0,6.1,f('#A5C8E9'))+path('M -4,-3 Q 0,-5 3,-3 M -4,3 Q 1,5 4,2')+path('M -9,2 C -9,-1 -3,-3 2,-4 C 7,-5 10,-4 9,-2 C 8,1 3,3 -2,4 C -7,5 -10,4 -9,2 Z',f('#F4D08A'))+path('M -7,2 Q 0,0 7,-3'),
        ()=>path('M 4,-8 C -3,-10 -9,-6 -9,0 C -9,7 -2,10 5,7 C -2,6 -5,-2 4,-8 Z',f('#F8D77F'))+eye(-3,-1)+smile(-2,2)+poly('5,-5 5.7,-3 8,-3 6.4,-1.5 7,.5 5,-.6 3,.5 3.6,-1.5 2,-3 4.3,-3',f('#F4D08A')),
        ()=>path('M -4,5 C -5,-1 -4,-5 0,-9 C 4,-5 5,-1 4,5 Z',f('#DCECF6'))+path('M -4,1 L -8,7 L -3,6 M 4,1 L 8,7 L 3,6',f('#E9A1A9'))+circle(0,-2,2.1,f('#A5D6DB'))+path('M -2,6 Q 0,12 2,6 Z',f('#F9C775'))
      ],
      animals:[
        ()=>path('M -8,-2 L -7,-9 L -2,-5 Q 0,-6 2,-5 L 7,-9 L 8,-2 C 10,4 5,8 0,8 C -5,8 -10,4 -8,-2 Z',f('#F4CC9E'))+poly('-6.5,-6.5 -3.5,-4.2 -6.2,-3.4',f('#F5A6AC'))+poly('6.5,-6.5 3.5,-4.2 6.2,-3.4',f('#F5A6AC'))+eye(-2.5,.2)+eye(2.5,.2)+cheeks(-4,2.4)+cheeks(4,2.4)+path('M -1.1,1.2 L 1.1,1.2 L 0,2.5 Z',f('#ECA1A7'))+path('M 0,2.5 Q -1,4 -2,3 M 0,2.5 Q 1,4 2,3 M -5,1 L -9,0 M -5,3 L -9,4 M 5,1 L 9,0 M 5,3 L 9,4'),
        ()=>path('M -5,-5 C -11,-7 -11,3 -7,5 L -4,1 Z',f('#C99B79'))+path('M 5,-5 C 11,-7 11,3 7,5 L 4,1 Z',f('#C99B79'))+path('M -6,-4 C -3,-9 3,-9 6,-4 C 10,1 7,8 0,8 C -7,8 -10,1 -6,-4 Z',f('#F5DEBA'))+el(-3,-1,2.4,3,f('#C99B79'),'none')+eye(-2.8,-.7)+eye(2.8,-.7)+el(0,3,3.9,2.9,f('#FFF2DC'))+path('M -1.7,1.2 Q 0,0 1.7,1.2 Q 0,3.8 -1.7,1.2 Z',f('#B68C75'))+path('M 0,3 Q -1.3,4.5 -2.2,3.8 M 0,3 Q 1.3,4.5 2.2,3.8'),
        ()=>path('M -1,-1 C -4,-10 -10,-9 -9,-3 C -9,1 -5,2 -3,2 C -9,1 -10,7 -5,8 C -2,8 -1,4 -1,1 Z',f('#F7B4CD'))+path('M 1,-1 C 4,-10 10,-9 9,-3 C 9,1 5,2 3,2 C 9,1 10,7 5,8 C 2,8 1,4 1,1 Z',f('#F7B4CD'))+el(-5,-3,2.1,2.6,f('#F7D986'))+el(5,-3,2.1,2.6,f('#F7D986'))+circle(-4,4.5,1.5,f('#B6DCD8'))+circle(4,4.5,1.5,f('#B6DCD8'))+el(0,1,1.5,5.5,f('#C9B6E9'))+circle(0,-4,1.6,f('#C9B6E9'))+path('M -1,-5 Q -2,-9 -4,-8 M 1,-5 Q 2,-9 4,-8'),
        ()=>el(-3,-5,2.5,5,f('#F2E1D5'))+el(3,-5,2.5,5,f('#F2E1D5'))+el(-3,-5,1.15,3.3,f('#F2AFB7'))+el(3,-5,1.15,3.3,f('#F2AFB7'))+el(0,3,7,5.9,f('#F2E1D5'))+eye(-2.7,2)+eye(2.7,2)+cheeks(-4.3,4)+cheeks(4.3,4)+path('M -1,3.3 L 1,3.3 L 0,4.5 Z',f('#F2AFB7'))+path('M 0,4.5 Q -1,6 -2,5 M 0,4.5 Q 1,6 2,5')
      ],
      dino:[
        // Friendly T. rex in profile: large jaw, counterbalancing tail, tiny two-fingered arms and two powerful legs.
        ()=>path('M -2,2 Q -3,5 -4,6 L -3,7 Q -1,7 -1,8.5 L -6,8.5 L -6.5,7 L -5,3 Z',f('#76B482'))+path('M -10,0.5 Q -6,1 -4,-2 Q -2,-4 0,-4.5 L 0,-6 Q 0,-9 4.2,-9 L 7.5,-8.3 Q 10,-7.8 10,-5.5 L 10,-3.2 Q 9.8,-1.7 7.3,-1.5 L 4.4,-1.5 Q 3.2,0 3.6,2 Q 5,4.5 2.2,6 L 3,7.2 Q 5.8,7.2 5.8,9 L 0.2,9 Q -1,8.8 -1.2,7 L -2,4.6 Q -6,4.2 -10,0.5 Z',f('#A5CE97'))+path('M -2.7,-0.3 Q 0,-2 2,0 Q 3,2 1,3.5 Q -1,4.5 -2.5,2 Z',f('#E2E9B5'))+path('M -.2,2 Q 1.5,2.2 2.8,1.3 M 2.8,1.3 L 4,1.5 M 2.8,1.3 L 3.8,.5 M -1.8,4.5 Q .6,3.3 1.8,4.5 M 2.5,8 L 2.5,8.8 M 4.1,8 L 4.1,8.8')+path('M 3.8,-3.7 Q 6.8,-2.7 9.6,-4.1')+poly('6,-3.1 6.7,-2.2 7.3,-3.2',f('#FFFFFF'))+eye(3.8,-6.3,1.25)+circle(4.15,-6.65,.34,'#FFFFFF','none')+eye(8.3,-6.1,.36),
        // Stegosaurus: recognizable broad back plates and a smiling, small head.
        ()=>path('M -7,0 L -8,-3 L -5,-2 L -4,-7 L -1,-4 L 1,-9 L 4,-4 L 6,-6 L 7,-1 Z',f('#EDAB72'))+path('M -10,2 Q -7,2 -6,-1 Q -3,-4 1,-3 Q 5,-3 7,0 Q 10,0.3 9,3 Q 8,5 5,4 L 4,8 L 1,8 L 1,5 L -2,5 L -3,8 L -6,8 L -5,4 Q -8,4 -10,2 Z',f('#A8CDE0'))+eye(7.3,1.4,.85)+path('M 7,3 Q 8,3.6 9,2.8')+circle(-2,.6,1.25,f('#DCEEF6'))+circle(1,2,1,f('#DCEEF6')),
        // Long-necked sauropod with a clear head, four legs and rounded spots.
        ()=>path('M -10,4 Q -6,3 -4,0 Q -1,-3 2,-1 Q 3,-4 3,-7 Q 3,-10 7,-9 Q 10,-8 9,-6 Q 8,-4 6,-5 L 6,0 Q 8,4 5,5 L 5,8 L 2,8 L 2,5 L -1,5 L -1,8 L -4,8 L -4,4 Q -7,6 -10,4 Z',f('#B8BCEB'))+eye(6.3,-7.2,.85)+eye(8.4,-7,.35)+circle(.3,1,1.3,f('#DDD8F5'))+circle(-2,2,.9,f('#DDD8F5'))+path('M 6,-5.7 Q 7,-5.1 8,-5.8 M 3,6 L 3,7 M -2,6 L -2,7'),
        ()=>path('M 0,-9 C -5,-9 -8,-2 -7,4 C -6,10 6,10 7,4 C 8,-2 5,-9 0,-9 Z',f('#F8E5AC'))+path('M -7,1 L -3,-1 L -1,2 L 2,-2 L 5,1 L 7,0')+circle(-2,-5,1,f('#C6D9A9'))+circle(3,5,1.3,f('#C6D9A9'))
      ],
      nature:[
        ()=>path('M 0,1 L 0,9 M 0,6 Q -7,2 -6,7 Q -3,9 0,7 M 0,5 Q 7,1 6,6 Q 3,8 0,6',f('#A9D7A7'))+circle(0,-5.5,3,f('#F5ABD0'))+circle(4,-2.6,3,f('#F5ABD0'))+circle(2.7,2,3,f('#F5ABD0'))+circle(-2.7,2,3,f('#F5ABD0'))+circle(-4,-2.6,3,f('#F5ABD0'))+circle(0,-1.5,2.8,f('#F6D478')),
        ()=>path('M 0,1 L 0,9 M 0,7 Q -7,2 -7,7 Q -3,9 0,7 M 0,5 Q 7,1 7,6 Q 3,8 0,6',f('#A1CB98'))+path('M -6,-7 L -2,-4 L 0,-8 L 2,-4 L 6,-7 C 8,0 4,3 0,3 C -4,3 -8,0 -6,-7 Z',f('#EAA7AE'))+path('M -2,-4 Q -4,0 0,2 M 2,-4 Q 4,0 0,2'),
        ()=>rect(-2,1,4,8,1,f('#C49A75'))+path('M -6,2 C -10,2 -10,-3 -6,-4 C -7,-8 -2,-10 0,-7 C 3,-10 8,-7 7,-3 C 11,-2 9,3 5,3 Q 0,6 -6,2 Z',f('#A5CFA0'))+circle(-4,-2,1,f('#EBB2A4'))+circle(3,-3,1,f('#EBB2A4'))+circle(2,1,1,f('#EBB2A4')),
        sun
      ],
      ocean:[
        // A recognizable fish: forked tail behind the body, fins, gill and side fin.
        ()=>path('M -5,-.7 L -9.6,-5.2 L -8.2,0 L -9.6,5.2 L -5,.7 Z',f('#F1A475'))+path('M -3,-3.7 Q -1,-7.8 3,-7 L 5,-3.2 Z',f('#F4B685'))+path('M -1,4 Q 1,7.5 4.5,6 L 5,3.5 Z',f('#F4B685'))+path('M -6,0 C -3,-5.8 3.5,-6.2 7.3,-3.2 Q 10.8,0 7.3,3.2 C 3.5,6.2 -3,5.8 -6,0 Z',f('#F8D58B'))+path('M 3.8,-4.1 Q 1.7,0 3.8,4.1 M -.5,-3.9 Q -2,0 -.5,3.9')+path('M 2,1 Q 0,4 -2.1,2.2 Q -.5,.2 2,1 Z',f('#F1A475'))+eye(5.9,-1.1,1.05)+circle(6.2,-1.45,.3,'#FFFFFF','none')+path('M 7.2,1.1 Q 8.3,1.5 8.9,.9'),

        ()=>el(-5,-4,2.8,2,f('#A9CFAB'))+el(-5,4,2.8,2,f('#A9CFAB'))+el(3,-4,2.8,2,f('#A9CFAB'))+el(3,4,2.8,2,f('#A9CFAB'))+el(6,0,3.4,2.7,f('#A9CFAB'))+el(-1,0,6.3,5.1,f('#CEDC9D'))+path('M -4,-2 L 0,-3.5 L 3,-1 L 2,3 L -2,3 Z M -4,-2 L -6,-3 M 0,-3.5 L 0,-5 M 3,-1 L 5,-2 M 2,3 L 3,5 M -2,3 L -4,5')+eye(7,-.5),
        // Eight rounded arms, drawn behind the head; no ambiguous extra appendages.
        ()=>{let arms='';for(const sign of [-1,1]){
          const X=x=>sign*x;
          arms+=path(`M ${X(4)},-.5 C ${X(7)},-1 ${X(9)},-.5 ${X(9.5)},1 Q ${X(10)},3 ${X(8.2)},3 Q ${X(7.8)},3 ${X(7.5)},2 Q ${X(7)},1 ${X(4.3)},2 Z`,f('#BFA6E1'));
          arms+=path(`M ${X(3.5)},.5 C ${X(6.4)},1 ${X(9)},3.2 ${X(8.5)},5.4 Q ${X(8.1)},7.2 ${X(6.7)},6.2 Q ${X(6.4)},5.7 ${X(6.7)},4.8 Q ${X(6)},3 ${X(3)},3 Z`,f('#CDBBEA'));
          arms+=path(`M ${X(2)},1.1 C ${X(4)},2.8 ${X(6)},5.2 ${X(5.6)},7.6 Q ${X(5)},9.2 ${X(3.8)},8.3 Q ${X(3.4)},7.9 ${X(3.7)},7.2 Q ${X(3.8)},5 ${X(1)},3.1 Z`,f('#CDBBEA'));
          arms+=path(`M ${X(.4)},1.5 Q ${X(2.6)},4.1 ${X(2.5)},7.9 Q ${X(2.4)},10 ${X(.9)},9.1 Q ${X(.1)},8.7 ${X(.7)},7.6 Q ${X(.5)},5 ${X(.1)},3.2 Z`,f('#CDBBEA'));
        }return arms+path('M -6,0 C -8,-4 -4.5,-8.6 0,-8.6 C 4.5,-8.6 8,-4 6,0 Q 5,3.2 0,3.3 Q -5,3.2 -6,0 Z',f('#CDBBEA'))+eye(-2.2,-2,1)+eye(2.2,-2,1)+smile(0,.3)+cheeks(-4,.2)+cheeks(4,.2);},
        ()=>path('M -8,4 C -10,-1 -7,-6 -4,-5 C -4,-9 1,-9 2,-6 C 6,-8 10,-3 8,4 L 0,8 Z',f('#F5C7B2'))+path('M 0,8 L -6,-3 M 0,8 L -2,-6 M 0,8 L 3,-5 M 0,8 L 7,-2')
      ],
      rainbow:[
        ()=>{let out='';const colors=['#F3A5A3','#F8C47C','#F6DF8F','#A7D6AC','#A6C7E9'];const arc=(r,rev)=>{const k=+(r*.55228475).toFixed(3),b=4;return rev?`C ${r},${b-k} ${k},${b-r} 0,${b-r} C ${-k},${b-r} ${-r},${b-k} ${-r},${b}`:`C ${-r},${b-k} ${-k},${b-r} 0,${b-r} C ${k},${b-r} ${r},${b-k} ${r},${b}`;};for(let i=0;i<5;i++){const r=+(9-i*1.35).toFixed(2),q=+(r-1.35).toFixed(2);out+=path(`M ${-r},4 ${arc(r,false)} L ${q},4 ${arc(q,true)} Z`,f(colors[i]),st,Math.min(Number(sw),.44));}return out;},
        cloud,
        ()=>path('M -9,0 C -9,-6 -4,-9 0,-9 C 4,-9 9,-6 9,0 Q 6,-2 3,0 Q 0,-2 -3,0 Q -6,-2 -9,0 Z',f('#F3AEC0'))+path('M 0,-9 Q -4,-6 -3,0 M 0,-9 Q 4,-6 3,0 M 0,-.5 L 0,6 Q 0,10 4,8 Q 5,7 4,6'),
        sun
      ],
      vehicles:[
        ()=>path('M -9,3 L -8,-1 L -5,-2 L -3,-5 L 4,-5 L 7,-2 L 9,-1 L 9,4 L -9,4 Z',f('#ECA6A7'))+poly('-4,-2 -2,-4 0,-4 0,-2',f('#D7ECF3'))+poly('1,-4 3,-4 5,-2 1,-2',f('#D7ECF3'))+circle(-5,4,2.3,f('#879C9C'))+circle(5,4,2.3,f('#879C9C'))+circle(-5,4,.9,f('#FFFFFF'))+circle(5,4,.9,f('#FFFFFF')),
        ()=>rect(-9,-6,18,11,2,f('#F6D68E'))+rect(-7,-4,4,4,.65,f('#DCEAF4'))+rect(-2,-4,4,4,.65,f('#DCEAF4'))+rect(3,-4,4,4,.65,f('#DCEAF4'))+path('M -8,2 H 8')+circle(-5,5,2.2,f('#8D9B9E'))+circle(5,5,2.2,f('#8D9B9E')),
        ()=>path('M 0,-9 Q 2,-9 2,-5 L 2,-1 L 9,3 L 9,5 L 2,3 L 2,6 L 5,8 L 0,7 L -5,8 L -2,6 L -2,3 L -9,5 L -9,3 L -2,-1 L -2,-5 Q -2,-9 0,-9 Z',f('#B7D6E9'))+path('M -1,-5 Q 0,-6 1,-5'),
        ()=>path('M -9,3 L 9,3 L 5,8 L -5,8 Z',f('#EFA9A4'))+path('M 0,-9 L 0,2 L -8,2 Z',f('#F6D88F'))+path('M 1,-7 L 8,2 L 1,2 Z',f('#B5D9D6'))
      ],
      shapes:[()=>circle(0,0,7,f('#B8DCD8')),()=>poly('0,-8 8,7 -8,7',f('#F6D68E')),()=>rect(-7,-7,14,14,2,f('#C6B8E8')),heart],
      school:[
        ()=>poly('-7,4 3,-7 7,-3 -3,8 -8,9',f('#F6D17D'))+poly('-7,4 -3,8 -8,9',f('#F4DCC3'))+poly('-8,9 -7,6 -5,8',f('#7D8B8B'))+poly('3,-7 5,-9 9,-5 7,-3',f('#EBA6B1'))+path('M -5,5 L 5,-5'),
        // Open book with an actual cover, spine and stacked page edges.
        ()=>path('M 0,-5.8 Q -4,-9 -9.5,-7 L -9.5,7 Q -4.8,6 0,9 Q 4.8,6 9.5,7 L 9.5,-7 Q 4,-9 0,-5.8 Z',f('#719DAF'))+path('M 0,-5.8 Q -4.2,-8 -8,-6.7 L -8,5.7 Q -4,4.9 0,7.4 Q 4,4.9 8,5.7 L 8,-6.7 Q 4.2,-8 0,-5.8 Z',f('#E8D9B9'))+path('M 0,-5.8 Q -4.1,-9 -8,-7.6 L -8,4.4 Q -3.8,3.5 0,6.3 Q 3.8,3.5 8,4.4 L 8,-7.6 Q 4.1,-9 0,-5.8 Z',f('#FFF9EA'))+path('M 0,-5.8 V 7.4 M -6.4,-4.8 Q -4,-5.3 -1.8,-3.8 M -6.4,-2.3 Q -4,-2.8 -1.8,-1.3 M -6.4,.2 Q -4,-.3 -1.8,1.2 M 1.8,-3.8 Q 4,-5.3 6.4,-4.8 M 1.8,-1.3 Q 4,-2.8 6.4,-2.3 M 1.8,1.2 Q 4,-.3 6.4,.2'),
        ()=>path('M -3,-6 C -3,-10 3,-10 3,-6', 'none')+rect(-7,-6,14,14,3,f('#C3B9E9'))+rect(-5,1,10,5,1.5,f('#F5D18F'))+path('M -5,-2 H 5')+circle(0,-1,.7,f('#FFFFFF')),
        ()=>rect(-9,-3,18,6,1,f('#F6D494'))+path('M -6,-3 V 0 M -3,-3 V -1 M 0,-3 V 1 M 3,-3 V -1 M 6,-3 V 0')
      ],
      forest:[
        ()=>path('M -8,-8 L -1,-4 L 1,-4 L 8,-8 L 8,1 Q 6,7 0,9 Q -6,7 -8,1 Z',f('#E9AB7F'))+path('M -8,0 Q -4,-1 0,4 Q 4,-1 8,0 Q 6,7 0,9 Q -6,7 -8,0 Z',f('#FFF0D9'))+eye(-3,0)+eye(3,0)+circle(0,4.7,.9,st,'none')+smile(0,6),
        ()=>rect(-2,0,4,8,1.5,f('#F4E5CA'))+path('M -9,1 C -9,-5 -5,-9 0,-9 C 5,-9 9,-5 9,1 Z',f('#ECA6A3'))+circle(-4,-3,1.5,f('#FFFFFF'))+circle(2,-5,1.8,f('#FFFFFF'))+circle(5,-1,1.2,f('#FFFFFF')),
        ()=>path('M -7,-3 L -7,-8 L -2,-5 L 2,-5 L 7,-8 L 7,-3 C 10,2 8,8 0,8 C -8,8 -10,2 -7,-3 Z',f('#C9AD95'))+circle(-3,-1,3,f('#F5E3BE'))+circle(3,-1,3,f('#F5E3BE'))+eye(-3,-1,1)+eye(3,-1,1)+poly('0,1 -1.2,2 0,3.5 1.2,2',f('#F7D18C'))+path('M -3,5 Q -2,6 -1,5 M 1,5 Q 2,6 3,5'),
        // Hedgehog in profile, with a round spiny back, pointed face and little feet.
        ()=>el(-5,6.1,2,1.25,f('#CFAC8E'))+el(2,6.1,2,1.25,f('#CFAC8E'))+path('M -9.4,3 L -9.8,.2 L -8.7,-1.2 L -9.5,-3.5 L -7,-3.8 L -7.1,-6.3 L -4.8,-5.8 L -3.6,-8 L -1.4,-6.9 L .2,-8.7 L 2,-6.5 L 4.1,-7.2 L 4.6,-4.6 L 6.6,-4.4 L 5.8,-1.7 L 7,0 L 4.8,4.7 Q 1.2,7 -4.5,6.8 Q -8.8,6.2 -9.4,3 Z',f('#B58C75'))+path('M 1.3,4.9 Q -.1,3.2 1.2,.2 Q 1.8,-2.2 3.4,-2 Q 5,-1.8 5.5,.7 L 9.5,2.8 Q 10.2,3.6 8.7,4.4 Q 5.2,6.6 1.3,4.9 Z',f('#F4D7B8'))+path('M 2.1,.2 Q 1,-1.6 2.5,-1.9 Q 4,-1.8 3.6,-.1',f('#EAC0A9'))+eye(5.5,1.2,.85)+circle(9.3,3.05,.8,st,'none')+path('M 6,3.8 Q 7,4.4 8.1,3.8 M -6.5,-.4 L -5.7,-2.2 M -4.3,2 L -3.5,.2 M -2.6,-3 L -1.8,-4.8 M -.5,1.2 L .2,-.5')
      ]
    };
    const set=variants[theme];if(!set)return '';
    const inner=set[((idx%set.length)+set.length)%set.length]();
    return `<g transform="translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${sc.toFixed(4)})" opacity="${p.opacity}">${inner}</g>`;
  }

  /* Icono de premio pequeño al final de cada fila (estrella o corazón de contorno) */
  function rewardSvg(cx, cy, sizeMm, mode) {
    if (mode === 'minimal') return '';
    const p = paletteForMode(mode);
    const sc = sizeMm / 20;
    const sw = (p.sw / sc).toFixed(2);
    const fill = mode === 'color' ? '#FFF8E1' : '#FFFFFF';
    const st = mode === 'inkSaver' ? '#999999' : p.stroke;
    return `<g transform="translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${sc.toFixed(4)})" opacity="${mode === 'inkSaver' ? 0.5 : 0.85}">` +
      `<polygon points="0,-9 2.6,-2.8 9,-2.2 4,2.1 5.6,8.6 0,5.2 -5.6,8.6 -4,2.1 -9,-2.2 -2.6,-2.8" fill="${fill}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>` +
      `</g>`;
  }

  const THEMES=['stars','animals','nature','dino','ocean','rainbow','vehicles','shapes','school','forest'];
  function desiredSize(state){return Math.max(4.5,Math.min(32,Number(state.decorSizeMm)||11));}
  function cornerPositions(page,state){
    const m=page.margins, room=Math.min(m.left,m.right,m.top,m.bottom);
    const size=Math.max(0,Math.min(desiredSize(state),(room-4)/1.2));
    return {size,points:[[0,m.left/2+1,m.top/2+1],[1,page.widthMm-m.right/2-1,m.top/2+1],[2,m.left/2+1,page.heightMm-m.bottom/2-1],[3,page.widthMm-m.right/2-1,page.heightMm-m.bottom/2-1]]};
  }
  function pageMotifs(page,state){
    if(!page.showDecor||state.decorTheme==='none'||state.printMode==='minimal')return [];
    const m=page.margins,W=page.widthMm,H=page.heightMm,out=[],sz=desiredSize(state);
    const place=(idx,x,y,size)=>{if(size>=4)out.push({idx,x,y,size});};
    const count=Number(state.decorCornerCount??4);
    const intensity=Math.max(0,Math.min(3,Number(state.decorIntensity)||0));
    if(state.decorLayout==='coloring'){
      // Larger, non-repetitive illustrations in their own print-safe bands.
      // Use the same motif geometry in preview, SVG and vector PDF exports.
      const topSize=Math.min(sz,(m.top-6)/1.2,(W-12)/3),
        bottomSize=Math.min(sz,(m.bottom-6)/1.2,(W-12)/3);
      const offset=((page.pageNumber||1)-1)%4;
      if(intensity&&state.decorHeader){
        if(intensity===1)place(offset,W*.5,m.top/2,topSize);
        else {place(offset,W*.30,m.top/2,topSize);place(offset+1,W*.70,m.top/2,topSize);}
      }
      if(intensity&&state.decorFooter){
        if(intensity===3){place(offset+2,W*.30,H-m.bottom/2,bottomSize);place(offset+3,W*.70,H-m.bottom/2,bottomSize);}
        else place(offset+2,W*.50,H-m.bottom/2,bottomSize);
      }
      return out;
    }
    const corners=cornerPositions(page,state);
    if(state.decorCorners&&count>0)for(const [idx,x,y] of corners.points.slice(0,count>=4?4:2))place(idx,x,y,corners.size);
    if(state.decorMargins&&intensity){
      const maxCount=state.printMode==='inkSaver'?intensity:intensity*2;
      const start=m.top+Math.max(12,sz*.85),end=H-m.bottom-Math.max(12,sz*.85);
      const num=Math.max(0,Math.min(maxCount,Math.floor((end-start)/Math.max(14,sz*1.4))+1));
      const lsize=Math.min(sz,(m.left-4)/1.2),rsize=Math.min(sz,(m.right-4)/1.2);
      for(let i=0;i<num;i++){
        const y=num===1?(start+end)/2:start+(end-start)*i/(num-1);
        place((i+1)%4,m.left/2+1,y,lsize);
        place((i+3)%4,W-m.right/2-1,y,rsize);
      }
    }
    // Header/footer ornaments stay outside the actual writing and title areas.
    const topSize=Math.min(sz*.9,(m.top-4)/1.2),bottomSize=Math.min(sz*.8,(m.bottom-4)/1.2);
    if(state.decorHeader&&W-m.left-m.right>40){place(3,W*.30,m.top/2+1,topSize);place(2,W*.70,m.top/2+1,topSize);}
    if(state.decorFooter&&W-m.left-m.right>40){place(1,W*.35,H-m.bottom/2-1,bottomSize);place(0,W*.65,H-m.bottom/2-1,bottomSize);}
    return out;
  }
  function frameBox(page,state){
    const m=page.margins;
    // A border goes just outside the text zone, leaving the art in the outer margins.
    if(state.decorMargins||state.decorLayout==='coloring'){
      const x=Math.max(1,m.left-1),y=Math.max(1,m.top-1);
      return {x,y,w:Math.max(1,page.widthMm-x-Math.max(1,m.right-1)),h:Math.max(1,page.heightMm-y-Math.max(1,m.bottom-1))};
    }
    const pad=Math.max(2,Math.min(4,m.left*.42,m.top*.42,m.right*.42,m.bottom*.42));
    return {x:pad,y:pad,w:page.widthMm-pad*2,h:page.heightMm-pad*2};
  }

  root.Trazo = root.Trazo || {};
  root.Trazo.Decor = { paletteForMode, motifSvg, rewardSvg, cornerPositions, pageMotifs, frameBox, THEMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = { paletteForMode, motifSvg, rewardSvg, cornerPositions, pageMotifs, frameBox, THEMES };
})(typeof window !== 'undefined' ? window : globalThis);
