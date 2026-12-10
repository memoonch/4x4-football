const boot=document.querySelector('#boot-ui')||document.createElement('section');boot.id='boot-ui';boot.setAttribute('aria-label','Loading 4x4 Football');if(!boot.firstElementChild)boot.innerHTML=`<div class="boot-card"><img class="boot-logo" src="./game-files/webgl/ui/boot-logo.webp?v=clean-edge-2" alt="4x4 Football"><div class="boot-track" role="progressbar" aria-label="Loading game" aria-valuemin="0" aria-valuemax="100" aria-valuenow="20"><i style="width:20%"></i></div><strong class="boot-status">LOADING GAME · 20%</strong></div>`;if(!boot.isConnected)document.querySelector('#game').append(boot);
const bar=boot.querySelector('.boot-track'),fill=bar.querySelector('i'),status=boot.querySelector('.boot-status');
let starting=false;
const intro=new Audio('./game-files/webgl/ui/audio/fog-intro.mp3');
intro.preload='auto';intro.loop=false;
const logo=boot.querySelector('.boot-logo');
// Automatic attempt only; never replay on clicks or key presses.
logo.decode().catch(()=>{}).then(()=>intro.play()).catch(error=>{
 if(error.name!=='NotAllowedError')console.warn('Preloader audio unavailable',error);
});
window.soccerBoot={update(percent){
 const progress=Math.max(0,Math.min(100,Number(percent)||0));
 window.soccerStartup?.preparing(progress);
 if(progress===100&&!starting){starting=true;setTimeout(()=>{try{
 const accepted=document.querySelector('ruffle-player').ruffle().callExternalInterface('soccerBootContinue');
 if(accepted===false)throw new Error('Game is not ready');
 }catch(error){starting=false;window.soccerStartup?.fail(error);}},0);}return true;
},hide(){window.soccerStartup?.finish();boot.hidden=true;}};
