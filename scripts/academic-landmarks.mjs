// Each building uses its own plot dimensions in campus.ts. Front is +Z.
export async function academicLandmarks({box,hip,save,glass,stone}) {
  const ivory='#fff4dc', sand='#e9cc9d', white='#f8f8ef', bronze='#9a5946'
  const teal='#478996', rim='#aec6bf', slate='#5a7381', grass='#679953'
  const sides=[-1,1]
  // Set-back window bands with transoms and raised mullions.
  function glazing(x,y,z,w,h,panes,color=glass) {
    box(color,x,y,z,w,h,.045)
    box(rim,x,y+h*.23,z+.028,w,.023,.025)
    for(let i=1;i<panes;i++)box(rim,x+w*(i/panes-.5),y,z+.03,.024,h,.024)
  }
  function shell(x,z,w,d,h,levels,wall=ivory) {
    box(wall,x,h/2,z,w,h,d)
    box(stone,x,.11,z,w+.1,.22,d+.1)
    box(white,x,h,z,w+.12,.09,d+.12)
    box(slate,x,h+.05,z,w-.2,.04,d-.2)
    for(let i=0;i<levels;i++){
      const pitch=(h-.28)/levels, y=.18+pitch*(i+.5)
      box(glass,x,y,z-d/2,w-.25,pitch*.61,.04)
      for(const s of sides)for(let j=0;j<4;j++){
        box(glass,x+s*w/2,y,z+d*(j-1.5)/4,.04,pitch*.6,d*.16)
      }
    }
    const bays=Math.ceil(w/.72)
    for(let i=1;i<bays;i++)box(wall,x+w*(i/bays-.5),h/2,z-d/2-.03,.09,h,.06)
  }
  function doors(z,y,w,h){
    glazing(0,y+h/2,z,w,h,4,glass)
    for(const s of sides){
      box(ivory,s*w/2,y+h/2,z+.04,.055,h,.08)
      box(sand,s*.053,y+h*.44,z+.06,.019,h*.29,.024)
    }
  }
  function stairs(z,w,h,length,n){
    for(let i=0;i<n;i++){
      const rise=h*(1-i/n)
      box(stone,0,rise/2,z+(i+.5)*length/n,w,rise,length/n)
      box(white,0,rise,z+(i+1)*length/n,w,.022,.04)
    }
  }
  function planter(x,z,w,d){
    box(stone,x,.105,z,w,.21,d)
    box(grass,x,.23,z,w-.09,.18,d-.09)
    for(let i=-2;i<=2;i++)box('#ffac72',x+i*w/6,.34,z,.12,.09,.14)
  }
  function pergola(x,z,w,y,count){
    for(const s of sides)box(white,x,y,z+s*.49,w,.1,.1)
    for(let i=0;i<=count;i++){
      const u=x+w*(i/count-.5)
      box(white,u,y,z,.08,.11,1.09)
      if(i%2===0)box(white,u,y-.27,z-.42,.11,.55,.12)
    }
  }

  // South library: paired end towers, lantern, recessed central bay and forecourt.
  shell(0,-1.6,8.16,4.4,4.13,7)
  for(const s of sides){
    for(let j=0;j<5;j++){
      const x=s*(1.47+j*.5)
      for(let i=0;i<7;i++)glazing(x,.48+i*.535,.62,.322,.39,2)
      box(sand,x+.225*s,1.48,.67,.09,2.33,.16)
    }
    for(const y of [2.63,3.71])box(white,s*2.62,y,.69,2.86,.08,.18)
    shell(s*4.16,-.36,.72,2.8,4.28,7,sand)
    for(let i=0;i<7;i++)glazing(s*4.16,.5+i*.546,1.05,.29,.32,2)
    hip(s*4.16,4.5,-.36,.97,3.04,.2,slate)
    box(sand,s*1.03,2.22,.89,.47,4.44,.77)
    box(ivory,s*1.03,2.37,1.29,.22,3.83,.09)
    for(const y of [2.68,4.4])box(white,s*1.03,y,1.01,.65,.14,.92)
    hip(s*1.03,4.62,.88,.84,1.04,.23,slate)
    shell(s*3.41,1.52,2.89,1.62,1.27,2,sand)
    glazing(s*3.41,.66,2.35,2.55,.78,8)
    planter(s*3.34,3.45,2.78,1.39)
  }
  box(ivory,0,2.42,.16,1.55,4.84,1.38)
  glazing(0,2.62,.87,1.48,4.27,6,teal)
  for(const y of [1.58,2.63,3.7,4.25,4.84])box(white,0,y,.99,1.64,.09,.56)
  hip(0,5.04,.18,1.82,1.7,.27,slate)
  box(white,0,1.49,1.75,3.28,.13,1.84)
  for(const x of [-1.45,-.94,.94,1.45])box(sand,x,.75,2.43,.16,1.5,.16)
  box(stone,0,.28,1.75,3.94,.56,1.9)
  doors(1,.56,1.48,.9)
  stairs(2.7,3.72,.55,1.47,9)
  box(stone,0,.04,5,2.64,.08,2)
  for(const x of [-1.22,1.22])box(bronze,x,.085,5,.06,.02,2)
  await save('library')

  // North library: white folded facade, broad reading room and red stone porch.
  shell(0,-1.25,5.72,4.46,4.23,4,white)
  for(let i=0;i<4;i++)glazing(0,1.05+i*.81,1,5.32,.56,16)
  box(white,0,4.05,1.04,5.64,.72,.49)
  for(const s of sides){
    shell(s*3.53,-1.68,1.75,3.83,4,4,white)
    for(let i=0;i<4;i++)glazing(s*3.6,.84+i*.85,.25,1.19,.54,4)
    box(white,s*2.81,2.28,1.03,.43,4.56,.93)
    box(stone,s*2.81,4,1.505,.27,.27,.04)
    box(bronze,s*.88,1.11,1.94,.22,1.06,.23)
    planter(s*3.63,1.55,1.34,1.98)
  }
  box(white,0,1.61,1.56,2.7,.14,1.2)
  box(bronze,0,1.83,2.08,2.72,.38,.2)
  box(stone,0,.31,1.68,6.03,.62,1.42)
  doors(1.11,.62,1.43,.93)
  stairs(2.39,6,.61,1.55,11)
  await save('northLibrary')

  // Eighth teaching building: eight levels with inset classroom balconies.
  shell(0,-.7,13.48,4.6,6.11,8,ivory)
  for(const s of sides){
    box(sand,s*1.22,3.63,1.8,.59,4.68,.44)
    box(white,s*6.33,3.13,1.71,.82,6.26,.38)
    glazing(s*6.25,3.22,1.92,.36,5.32,2,teal)
    for(let j=0;j<=4;j++){
      const x=s*(1.56+j*1.07)
      box(white,x,3,1.92,.13,6,.63)
      if(j===4)continue
      for(let i=0;i<8;i++){
        const y=.51+i*.71
        glazing(x+s*.535,y,1.63,.88,.53,3)
        box(white,x+s*.535,y-.303,1.91,1.07,.083,.65)
        if(i>=2){
          box(rim,x+s*.535,y-.115,2.195,.96,.04,.05)
          box(stone,x+s*.8,y-.22,2.1,.28,.15,.17)
        }
      }
    }
    pergola(s*3.56,1.42,5.24,6.69,12)
    planter(s*3.5,2.95,3.66,.75)
  }
  glazing(0,3.72,1.92,1.86,4.59,9,teal)
  for(let i=0;i<12;i++)box(rim,0,1.54+i*.38,1.97,1.87,.025,.035)
  glazing(0,.62,1.64,2.8,.96,6)
  box(white,0,1.38,2,3.25,.65,.81)
  for(let i=-4;i<=4;i++)box(glass,i*.238,1.43,2.41,.132,.24,.04)
  doors(1.68,.19,1.49,.86)
  stairs(1.67,2.82,.19,1.62,4)
  await save('teaching8')

  // Ninth teaching building: long ribbons of glazing and a sheltered landing.
  shell(0,-.65,9.65,2.44,4.29,7,stone)
  for(let i=0;i<7;i++){
    const y=.42+i*.575
    glazing(0,y,.593,9.41,.377,34)
    box(i<3?white:ivory,0,y+.247,.655,9.61,.15,.17)
  }
  for(const s of sides){
    for(const x of [1.17,2.34,3.51,4.7]){
      box(white,s*x,2.18,.78,.148,4.36,.42)
      box(ivory,s*x,2.9,1,.065,2.69,.05)
    }
    box(white,s*3.6,4.48,.59,.18,.54,.28)
    box(white,s*2.63,.71,1.15,.13,1.42,.13)
    planter(s*3.77,1.49,1.74,.69)
  }
  pergola(0,.27,7.2,4.76,14)
  box(white,0,1.42,1.11,6.63,.18,1.06)
  box(white,0,1.55,1.59,6.63,.21,.11)
  box(stone,0,.186,.92,5.37,.372,.7)
  doors(.77,.37,1.84,.94)
  stairs(1.27,4.89,.37,.69,6)
  await save('teaching9')
}
