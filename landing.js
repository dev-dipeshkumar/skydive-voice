(() => {
  const $ = id => document.getElementById(id);
  const story = $('story');
  const sticky = story.querySelector('.sticky');
  const theatre = story.querySelector('.theatre');
  const chapters = [...story.querySelectorAll('[data-chapter]')];
  const copy = [...story.querySelectorAll('[data-scene-copy]')];
  const screens = [...story.querySelectorAll('[data-screen]')];
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 710px)');
  const shots = [
    { tab:'Search results', address:'youtube.com/results', line:'Search YouTube for jazz piano.', label:'YOU SAID', glyph:'wave', caption:'01 — WORDS INTO ACTIONS', art:[24,61,43], signal:'#dbfa9c' },
    { tab:'Task interrupted', address:'Skydive / session', line:'Wait, open YouTube.', label:'YOUR CORRECTION', glyph:'stop-icon', caption:'02 — CHANGE DIRECTION', art:[78,49,33], signal:'#ffd2ae' },
    { tab:'Saved lesson', address:'Skydive / lessons', line:'Open Reports, then Monthly.', label:'LESSON SAVED', glyph:'bookmark', caption:'03 — REMEMBER THE ROUTE', art:[24,64,66], signal:'#b8f3db' }
  ];
  let active=-1, raf=0, start=0, span=1, cinematic=false;
  const clamp = n => Math.min(1,Math.max(0,n));
  const ease = n => { const t=clamp(n); return t*t*(3-2*t); };
  const lerp = (a,b,t) => a+(b-a)*t;
  function select(i) {
    if (i===active) return;
    active=i;
    copy.forEach((el,n) => {
      if (n!==i && el.contains(document.activeElement)) chapters[i].focus({preventScroll:true});
      el.hidden=n!==i;
      el.inert=n!==i;
      el.classList.toggle('is-active',n===i);
      screens[n].hidden=n!==i;
      if(n===i) chapters[n].setAttribute('aria-current','step');
      else chapters[n].removeAttribute('aria-current');
    });
    const shot=shots[i];
    $('window-tab').textContent=shot.tab;
    $('window-address').textContent=shot.address;
    $('voice-label').textContent=shot.label;
    $('voice-copy').textContent=shot.line;
    $('film-glyph').setAttribute('href',`#${shot.glyph}`);
    $('scene-code').textContent=`0${i+1} / 03`;
    $('scene-caption').textContent=shot.caption;
    story.style.setProperty('--signal',shot.signal);
  }
  function paint(p) {
    const beat=p<.33?0:p<.66?1:2;
    const region=p<.50?0:1;
    const blend=region===0?ease((p-.18)/.28):ease((p-.53)/.25);
    const rgb=shots[region].art.map((value,i)=>Math.round(lerp(value,shots[region+1].art[i],blend)));
    const push=ease((p-.07)/.29), pull=ease((p-.49)/.39);
    const edge=(p<.49?p-.33:p-.66), visibility=ease(Math.abs(edge)/.075);
    story.style.setProperty('--art',`rgb(${rgb.join(',')})`);
    story.style.setProperty('--journey',p);
    story.style.setProperty('--pitch',`${6+4*push-12*pull}deg`);
    story.style.setProperty('--turn',`${-10+21*push-16*pull}deg`);
    story.style.setProperty('--roll',`${2-5*push+4*pull}deg`);
    story.style.setProperty('--scale',1+.055*push-.09*pull);
    story.style.setProperty('--pan',`${-34*p}px`);
    story.style.setProperty('--copy-opacity',.2+.8*visibility);
    story.style.setProperty('--copy-y',`${(edge<0?-19:19)*(1-visibility)}px`);
    select(beat);
  }
  function draw() {
    raf=0;
    if (cinematic) paint(clamp((window.scrollY-start)/span));
  }
  function measure() {
    const previous=cinematic;
    cinematic=motion.matches;
    document.documentElement.classList.toggle('cinema',cinematic);
    start=story.getBoundingClientRect().top+window.scrollY-(parseFloat(getComputedStyle(sticky).top)||0);
    span=Math.max(1,story.offsetHeight-sticky.offsetHeight);
    if (cinematic) draw();
    else if (previous || active<0) paint([0,.5,.83][Math.max(0,active)]);
  }
  document.documentElement.classList.add('enhanced');
  chapters.forEach((button,n)=>button.addEventListener('click',()=>{
    if(cinematic) window.scrollTo({top:start+span*[0,.5,.83][n],behavior:'smooth'});
    else paint([0,.5,.83][n]);
  }));
  window.addEventListener('scroll',()=>{if(cinematic&&!raf)raf=requestAnimationFrame(draw);},{passive:true});
  window.addEventListener('resize',measure);
  motion.addEventListener('change',measure);
  theatre.addEventListener('pointermove',e=>{
    if(!motion.matches||e.pointerType!=='mouse')return;
    const r=theatre.getBoundingClientRect();
    story.style.setProperty('--pointer-x',`${((e.clientX-r.left)/r.width-.5)*7}deg`);
    story.style.setProperty('--pointer-y',`${((r.top-e.clientY)/r.height+.5)*7}deg`);
  });
  theatre.addEventListener('pointerleave',()=>{
    story.style.removeProperty('--pointer-x');story.style.removeProperty('--pointer-y');
  });
  measure();
})();

(() => {
  const $ = id => document.getElementById(id);
  const presetButtons=[...document.querySelectorAll('[data-demo]')];
  const view=$('sim-view'), stopButton=$('demo-stop'), form=$('demo-form'), input=$('demo-input');
  const examples={
    youtube:{ say:'Open YouTube', address:'youtube.com', title:'YouTube', results:['Jazz in a Rainy City','A Studio Tour in Five Minutes','Music to Work To'] },
    search:{ say:'Search YouTube for jazz piano', address:'youtube.com/results', title:'Jazz piano', results:['Late Night Jazz Piano','Sunday Jazz Standards','Easy Jazz Piano'] },
    tab:{ say:'Open a new tab', address:'New Tab', title:'New tab opened' }
  };
  let timer=0;
  function status(state,label) { const badge=$('demo-state');badge.textContent=label;badge.dataset.status=state; }
  function say(who,message) { $('demo-speaker').textContent=who;$('demo-reply').textContent=message; }
  function render(title,detail,icon='mark') {
    // Icon names and all HTML templates below are local constants, not user input.
    view.innerHTML=`<div class="sim-content enter"><div class="sim-icon"><svg aria-hidden="true"><use href="#${icon}"/></svg></div><p class="mono">Browser preview</p><h3></h3><p></p></div>`;
    view.querySelector('h3').textContent=title;
    view.querySelector('p:last-child').textContent=detail;
  }
  function results(example) {
    view.innerHTML='<div class="sim-content results-card enter"><p class="mono">Demo results / YouTube</p><h3></h3></div>';
    const card=view.firstElementChild;
    card.querySelector('h3').textContent=example.title;
    example.results.forEach((text,i)=>{
      const row=document.createElement('div'); row.className='screen-row';
      row.innerHTML=`<i class="thumb thumb-${'abc'[i]}"><svg aria-hidden="true"><use href="#wave"/></svg></i><div><b></b><small>Simulated result</small></div>`;
      row.querySelector('b').textContent=text;card.append(row);
    });
  }
  function reset(){if(timer)clearTimeout(timer);timer=0;stopButton.disabled=true;presetButtons.forEach(b=>b.setAttribute('aria-pressed','false'));}
  function stop(){if(!timer)return;reset();status('stopped','Stopped');say('Skydive','Task stopped. Ready for your next command.');$('sim-address').textContent='New Tab';render('Stopped. Still ready.','Choose another command whenever you’re ready.','stop-icon');}
  function run(key){
    reset();const sample=examples[key];if(!sample)return;
    stopButton.disabled=false;
    presetButtons.find(b=>b.dataset.demo===key)?.setAttribute('aria-pressed','true');
    status('working','Working');say('Your command',sample.say);$('sim-address').textContent='Working…';
    render(sample.say,'Simulating the task. Try Stop task or give it another command.','wave');
    timer=setTimeout(()=>{
      reset();status('ready','Ready');$('sim-address').textContent=sample.address;say('Skydive',`${sample.title}.`);
      if(sample.results)results(sample);else render(sample.title,'Ready for your next command.');
    },2100);
  }
  presetButtons.forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>run(b.dataset.demo));});
  stopButton.addEventListener('click',stop);
  form.addEventListener('submit',e=>{
    e.preventDefault();const value=input.value.trim().toLowerCase().replace(/[.!?]+$/,'');if(!value)return;
    input.value='';if(/^(?:stop|cancel|stop task)$/.test(value))return stop();
    const text=value.replace(/^(?:wait|actually)[,\s]+/,'');
    const key=Object.keys(examples).find(k=>examples[k].say.toLowerCase()===text)||(text==='new tab'?'tab':null);
    if(key)run(key);else say('Skydive','This demo supports the three example commands. Try “open a new tab”.');
  });
  document.addEventListener('keydown',event=>{if(timer&&event.altKey&&event.shiftKey&&event.code==='KeyX'){event.preventDefault();stop();}});
})();
