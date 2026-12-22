import * as THREE from '../vendor/three.module.js';
import { CHARACTERS } from './roster.js';
import { createDemoAvatar } from './demo-avatar.js';
import { createCharacter, disposeCharacter } from './characters.js';

export class CharacterPicker {
  constructor(onConfirm,onClose) {
    this.onConfirm=onConfirm;this.onClose=onClose;
    this.overlay=document.getElementById('character-overlay');
    this.selected=CHARACTERS[0];this.opened=false;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0xe3e5d8);
    this.camera=new THREE.PerspectiveCamera(32,1,.1,30);this.camera.position.set(0,1.2,4.7);this.camera.lookAt(0,1,0);
    this.renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.25;
    this.scene.add(new THREE.HemisphereLight(0xffffff,0x8b9779,2.4));
    const sun=new THREE.DirectionalLight(0xfff1dc,3);sun.position.set(-3,6,5);this.scene.add(sun);
    const rim=new THREE.DirectionalLight(0xe0efff,2);rim.position.set(3,3,-2);this.scene.add(rim);
    const stage=new THREE.Mesh(new THREE.CylinderGeometry(.7,.76,.06,48),new THREE.MeshStandardMaterial({color:0xc2cbb3,roughness:1}));
    stage.position.y=-.04;this.scene.add(stage);
    this.overlay.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const buttons=[...this.overlay.querySelectorAll('button:not([disabled])')].filter(b=>b.getClientRects().length);
      const first=buttons[0],last=buttons[buttons.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
    this.cards=[];
    const grid=document.getElementById('character-grid');
    this.renderer.setSize(220,250,false);
    for(const person of CHARACTERS) {
      this.setModel(person);this.renderer.render(this.scene,this.camera);
      const button=document.createElement('button');button.type='button';button.className='character-card';button.dataset.character=person.id;
      button.style.setProperty('--character-accent',person.accent);
      button.innerHTML=`<img alt="${person.name}的卡通角色" src="${this.renderer.domElement.toDataURL('image/png')}"><span>${person.name}</span><small>${person.tag}</small>`;
      button.addEventListener('click',()=>this.select(person));grid.appendChild(button);this.cards.push(button);
    }
    document.getElementById('character-preview').appendChild(this.renderer.domElement);
    document.getElementById('character-confirm').addEventListener('click',()=>{this.onConfirm(this.selected);this.close();});
    document.getElementById('character-cancel').addEventListener('click',()=>this.close());
    document.getElementById('rotate-left').addEventListener('click',()=>this.model.rotation.y-=Math.PI/4);
    document.getElementById('rotate-right').addEventListener('click',()=>this.model.rotation.y+=Math.PI/4);
    window.addEventListener('resize',()=>this.resize());
  }
  setModel(person) {
    if(this.model){this.scene.remove(this.model);disposeCharacter(this.model);}
    this.model=createDemoAvatar(person)||createCharacter(person);this.model.rotation.y=-.2;
    this.scene.add(this.model);
  }
  select(person) {
    this.selected=person;this.setModel(person);
    for(const card of this.cards){const active=card.dataset.character===person.id;card.classList.toggle('selected',active);card.setAttribute('aria-pressed',String(active));}
    document.getElementById('character-name').textContent=person.name;
    document.getElementById('character-pair').textContent=person.pair;
    document.getElementById('character-outfit').textContent=person.outfit;
    document.getElementById('character-confirm').textContent=`和${person.name}一起出发 ↗`;
    this.render();
  }
  open(person) {this.returnFocus=document.activeElement;this.opened=true;this.overlay.classList.remove('hidden');this.select(person);this.resize();document.getElementById('character-cancel').focus();}
  close() {this.opened=false;this.overlay.classList.add('hidden');this.onClose();this.returnFocus?.focus();}
  resize() {
    if(!this.opened)return;
    const rect=document.getElementById('character-preview').getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    this.renderer.setSize(rect.width,rect.height,false);this.camera.aspect=rect.width/rect.height;this.camera.updateProjectionMatrix();this.render();
  }
  render() {this.renderer.render(this.scene,this.camera);}
  update(dt) {if(this.opened){this.model.rotation.y+=dt*.18;this.render();}}
}
