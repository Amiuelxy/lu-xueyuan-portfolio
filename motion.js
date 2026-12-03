(() => {
  'use strict';
  const g=window.gsap,ST=window.ScrollTrigger;
  if(!g||!ST)return;
  g.registerPlugin(ST);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const desktop=matchMedia('(min-width: 801px) and (pointer: fine)');
  const home=document.body.classList.contains('horizontal-home');
  const panels=[...document.querySelectorAll('[data-chapter]')];
  const track=document.getElementById('chapter-track');
  let activeContext=null,workTween=null,opening=null,overlay=null,activePanel=null,disposed=false,chapterTurn=null,turnTarget=null;
  const ease='power3.out';
  function wrap(el){
    if(!el||el.querySelector(':scope > .motion-line'))return;
    const span=document.createElement('span');span.className='motion-line';
    while(el.firstChild)span.append(el.firstChild);
    el.append(span);el.classList.add('motion-clip');
  }
  document.querySelectorAll('.section-head .eyebrow,.section-head h2,.contact-section .eyebrow,.contact-section h2,.hero-name-en,.case-hero h1').forEach(wrap);
  document.querySelectorAll('.internship-gallery button,.interest-art').forEach(el=>el.classList.add('image-motion-frame'));
  function restore(){
    if(opening){const t=opening;opening=null;t.progress(1).kill();}
    overlay?.remove();overlay=null;
    document.body.classList.remove('is-opening');
  }
  function clear(){
    restore();workTween?.kill();workTween=null;
    activeContext?.revert();activeContext=null;
  }
  function stopTurn(){
    chapterTurn?.kill();chapterTurn=null;turnTarget=null;
    track?.classList.remove('is-turning');
  }
  function turnChapter(index){
    if(reduced.matches||disposed)return false;
    // Keep the current travel position when a visitor changes direction midway.
    stopTurn();
    track.classList.add('is-turning');turnTarget=panels[index].id;
    chapterTurn=g.timeline({onComplete(){track.classList.remove('is-turning');chapterTurn=null;turnTarget=null;ST.refresh();}});
    chapterTurn.to(track,{xPercent:-index*100,x:0,duration:.95,ease:'power3.inOut',force3D:true,overwrite:true},0);
    return true;
  }
  if(home)window.portfolioMotion={turnChapter};
  function imageIn(scope,at=0,tl){
    const imgs=[...scope.querySelectorAll('.internship-gallery img,.interest-art img')];
    if(!imgs.length)return;
    const frame=imgs.map(i=>i.closest('.image-motion-frame')).filter(Boolean);
    if(frame.length)tl.fromTo(frame,{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:1.15,stagger:.1,ease,clearProps:'clipPath'},at);
    // Leave parallax's translation alone; reveal changes only image scale.
    tl.fromTo(imgs,{scale:1.08},{scale:1,duration:1.35,stagger:.1,ease},at+.08);
  }
  function cardsFor(panel){
    if(panel.id==='education')return [...panel.querySelectorAll('.education-item')];
    if(panel.id==='experience')return [...panel.querySelectorAll('.experience-row')];
    if(panel.id==='projects')return [...panel.querySelectorAll('.work-categories,.work-category-caption,.work-carousel')];
    if(panel.id==='skills')return [...panel.querySelectorAll('.skills-grid article,.interests-layout')];
    if(panel.id==='contact')return [...panel.querySelectorAll('.contact-section>.container>p:not(.eyebrow),.contact-actions,.email-address,.footer-bottom')];
    return [];
  }
  function animateCard(card,tl,at,index=0){
    card.classList.add('motion-card');
    tl.fromTo(card,{'--entry-y':'44px'},{'--entry-y':'0px',duration:1.25,ease,clearProps:'--entry-y'},at);
    imageIn(card,at+.12,tl);
  }
  function enterPanel(panel){
    if(!panel||reduced.matches||disposed)return;
    clear();activePanel=panel;
    document.body.classList.add('motion-enabled');
    activeContext=g.context(()=>{
      if(panel.id==='home'){
        const intro=hero(false);
        if(chapterTurn&&turnTarget===panel.id)chapterTurn.add(intro,.18);
        return;
      }
      const visibleBottom=panel.getBoundingClientRect().bottom;
      const heading=panel.querySelector('.section-head')||panel.querySelector('.contact-section');
      const lines=heading?[...heading.querySelectorAll('.eyebrow > .motion-line,h2 > .motion-line')]:[];
      const tl=g.timeline({paused:true});
      if(lines.length){
        tl.fromTo(lines.filter((_,i)=>i%2===0),{xPercent:-10,yPercent:112,scaleY:1.2,skewY:2},{xPercent:0,yPercent:0,scaleY:1,skewY:0,duration:1.35,ease,clearProps:'transform'},0);
        tl.fromTo(lines.filter((_,i)=>i%2!==0),{yPercent:112},{yPercent:0,duration:1.2,ease,clearProps:'transform'},.18);
      }
      let n=0;
      cardsFor(panel).forEach((card,i)=>{
        const rect=card.getBoundingClientRect();
        if(rect.top<visibleBottom-20&&rect.bottom>panel.getBoundingClientRect().top){animateCard(card,tl,.4+n++*.12,i);}
        else{
          const seq=g.timeline({scrollTrigger:{trigger:card,scroller:panel,start:'top 94%',once:true}});
          animateCard(card,seq,0,i);
        }
      });
      panel.querySelectorAll('#interests .section-head .motion-line').forEach((line,i)=>{
        g.fromTo(line,{yPercent:115,xPercent:i?-0:-12,scaleY:i?1:1.3},{yPercent:0,xPercent:0,scaleY:1,duration:1.4,ease,clearProps:'transform',scrollTrigger:{trigger:line.parentElement,scroller:panel,start:'top 92%',once:true}});
      });
      if(desktop.matches){
        panel.querySelectorAll('.interest-art img').forEach(img=>g.fromTo(img,{yPercent:-3},{yPercent:3,ease:'none',scrollTrigger:{trigger:img.closest('.interest-art'),scroller:panel,start:'top bottom',end:'bottom top',scrub:1.2}}));
      }
      if(chapterTurn&&turnTarget===panel.id)chapterTurn.add(tl.play(0),.18);
      else tl.delay(.08).play(0);
    },panel);
    requestAnimationFrame(()=>ST.refresh());
  }
  function hero(intro){
    const panel=document.getElementById('home');
    const title=panel.querySelector('.hero-name-line');
    const english=panel.querySelector('.hero-name-en .motion-line');
    const portrait=panel.querySelector('.portrait');
    const copy=[...panel.querySelectorAll('.hello,.hero-manifesto,.hero-intro,.hero-tags,.hero-actions')];
    const base=intro?1.23:.08;
    const tl=g.timeline({onComplete(){if(opening===tl)opening=null;overlay?.remove();overlay=null;document.body.classList.remove('is-opening');}});
    if(intro){
      overlay=document.createElement('div');overlay.className='opening-screen';overlay.setAttribute('aria-hidden','true');
      overlay.innerHTML='<div class="opening-curtain"></div><div class="opening-content"><div class="opening-mark"><span class="motion-clip"><span class="motion-line">LU</span></span><span class="motion-clip"><span class="motion-line">XUEYUAN</span></span></div><div class="opening-rule"></div><div class="opening-label"><span>PERSONAL PORTFOLIO</span><span>陆学媛</span></div></div>';
      document.body.append(overlay);document.body.classList.add('is-opening');
      tl.fromTo(overlay.querySelectorAll('.motion-line'),{yPercent:112,scaleY:1.35},{yPercent:0,scaleY:1,duration:.95,stagger:.13,ease},0)
        .fromTo(overlay.querySelector('.opening-rule'),{scaleX:0},{scaleX:1,duration:.9,ease:'power2.inOut'},.2)
        .to(overlay.querySelector('.opening-content'),{y:-80,duration:1.15,ease:'power3.in'},1)
        .to(overlay,{yPercent:-100,duration:1.4,ease:'power4.inOut'},1.05);
      tl.fromTo(document.querySelector('.site-header'),{y:-90},{y:0,duration:1.1,ease,clearProps:'transform'},1.65);
      tl.fromTo(document.querySelector('.chapter-controls'),{yPercent:110},{yPercent:0,duration:1.2,ease,clearProps:'transform'},1.9);
      opening=tl;
    }
    tl.fromTo(title,{yPercent:115,xPercent:-5,scaleX:1.25,scaleY:.65,skewY:6},{yPercent:0,xPercent:0,scaleX:1,scaleY:1,skewY:0,duration:1.55,ease,clearProps:'transform'},base)
      .fromTo(english,{yPercent:115,xPercent:-10},{yPercent:0,xPercent:0,duration:1.4,ease,clearProps:'transform'},base+.16)
      .fromTo(portrait,{y:105,rotation:5,scale:.86,clipPath:'inset(100% 0 0 0)'},{y:0,rotation:0,scale:1,clipPath:'inset(0% 0 0 0)',duration:1.7,ease,clearProps:'transform,clipPath'},base+.1)
      .fromTo(copy,{y:45,clipPath:'inset(100% 0 0 0)'},{y:0,clipPath:'inset(0% 0 0 0)',duration:1.25,stagger:.1,ease,clearProps:'transform,clipPath'},base+.38)
      .fromTo(panel.querySelectorAll('.photo-note,.curiosity-sticker'),{y:45,rotation:-8,scale:.8},{y:0,rotation:0,scale:1,duration:1.5,stagger:.14,ease,clearProps:'transform'},base+.48)
      .fromTo(panel.querySelector('.intro-strip'),{scaleX:.3,clipPath:'inset(0 100% 0 0)'},{scaleX:1,clipPath:'inset(0 0% 0 0)',duration:1.6,ease,clearProps:'transform,clipPath'},base+.5);
    return tl;
  }
  function init(){
    stopTurn();
    if(home){const current=panels.indexOf(document.querySelector('[data-chapter].active'));g.set(track,{xPercent:-Math.max(0,current)*100,x:0});}
    if(reduced.matches){clear();document.body.classList.remove('motion-enabled');return;}
    disposed=false;
    if(home){
      const panel=document.querySelector('[data-chapter].active');
      if(panel?.id==='home'){
        clear();activePanel=panel;document.body.classList.add('motion-enabled');
        activeContext=g.context(()=>hero(true),panel);
      }else enterPanel(panel);
    }else{
      document.body.classList.add('motion-enabled');
      activeContext=g.context(()=>{
        g.fromTo('.case-hero h1 .motion-line',{yPercent:115,scaleY:1.3},{yPercent:0,scaleY:1,duration:1.5,ease,clearProps:'transform'});
        document.querySelectorAll('.case-section').forEach(section=>{
          const tl=g.timeline({scrollTrigger:{trigger:section,start:'top 92%',once:true}});
          tl.fromTo(section.querySelector('h2'),{y:48,clipPath:'inset(100% 0 0 0)'},{y:0,clipPath:'inset(0 0 0 0)',duration:1.25,ease,clearProps:'transform,clipPath'},0);
          tl.fromTo([...section.children].filter(el=>!el.matches('h2,.eyebrow')),{y:45},{y:0,duration:1.2,stagger:.1,ease,clearProps:'transform'},.2);
        });
      });
    }
  }
  document.addEventListener('portfolio:chapterchange',e=>enterPanel(e.detail.panel));
  document.addEventListener('portfolio:workchange',()=>{
    if(reduced.matches||activePanel?.id!=='projects'||!activeContext)return;
    workTween?.kill();
    activeContext.add(()=>{
      workTween=g.timeline();
      workTween.fromTo('.work-media',{x:-38,clipPath:'inset(0 100% 0 0)'},{x:0,clipPath:'inset(0 0% 0 0)',duration:1.2,ease,clearProps:'transform,clipPath'},0)
        .fromTo('.work-copy>*',{y:35},{y:0,duration:1.1,stagger:.075,ease,clearProps:'transform'},.12);
    });
  });
  document.addEventListener('toggle',e=>{
    if(reduced.matches||!e.target.matches('.experience-row[open]')||!activeContext)return;
    activeContext.add(()=>{const tl=g.timeline();imageIn(e.target,0,tl);});
    requestAnimationFrame(()=>ST.refresh());
  },true);
  document.querySelector('.opening-replay')?.addEventListener('click',()=>{
    if(reduced.matches)return;
    clear();const panel=document.getElementById('home');panel.scrollTop=0;
    activeContext=g.context(()=>hero(true),panel);
  });
  reduced.addEventListener('change',init);
  addEventListener('pagehide',()=>{disposed=true;stopTurn();clear();});
  addEventListener('pageshow',e=>{if(e.persisted)init();});
  init();
})();
