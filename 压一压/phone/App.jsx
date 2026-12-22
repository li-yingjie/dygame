import React,{useState,useRef,useEffect} from 'react'
import {View,Text,Pressable,StyleSheet,AppState,Platform} from 'react-native'
import {registerRootComponent} from 'expo'
import * as H from 'expo-haptics'
import {useKeepAwake} from 'expo-keep-awake'
import {WebView} from 'react-native-webview'
import {receiver,html} from './session'
const source={html,baseUrl:'https://press.invalid/'}
const S=H.ImpactFeedbackStyle
const signals={
 start:[[0,S.Light]],
 contact:[[0,S.Medium]],
 contact_hard:[[0,S.Rigid]],
 contact_soft:[[0,S.Soft]],
 contact_fragile:[[0,S.Light]],
 contact_spike:[[0,S.Rigid],[42,S.Light]],
 pressure:[[0,S.Soft]],
 pressure_hard:[[0,S.Rigid]],
 pressure_crinkle:[[0,S.Light],[46,S.Rigid]],
 pressure_soft:[[0,S.Soft]],
 pressure_fragile:[[0,S.Light]],
 crack:[[0,S.Rigid],[62,S.Light]],
 burst:[[0,S.Heavy],[74,S.Rigid],[148,S.Medium]],
 burst_ceramic:[[0,S.Heavy],[56,S.Rigid],[128,S.Light],[186,S.Light],[242,S.Soft],[296,S.Soft]],
 burst_can:[[0,S.Medium],[58,S.Rigid],[122,S.Soft]],
 burst_glass:[[0,S.Rigid],[38,S.Rigid],[76,S.Rigid],[128,S.Light]],
 burst_ice:[[0,S.Heavy],[52,S.Rigid],[104,S.Rigid],[162,S.Light]],
 burst_egg:[[0,S.Rigid],[54,S.Soft]],
 burst_squish:[[0,S.Medium],[68,S.Soft],[136,S.Soft]],
 burst_puncture:[[0,S.Rigid],[46,S.Medium],[98,S.Light]],
 burst_blocks:[[0,S.Rigid],[42,S.Light],[84,S.Rigid],[128,S.Light],[176,S.Soft]],
 burst_metal:[[0,S.Heavy],[56,S.Rigid],[118,S.Medium],[184,S.Light],[248,S.Soft]],
 pop:[[0,S.Light]],
 bottom:[[0,S.Heavy]],
 buy:[[0,S.Light],[78,S.Medium]],
 test:[[0,S.Light],[170,S.Heavy]]
}
const labels={
 start:'开始下压',
 contact:'接触果皮',
 contact_hard:'硬物碰触',
 contact_soft:'软弹接触',
 contact_fragile:'薄壳轻触',
 contact_spike:'尖刺扎入',
 pressure:'多汁加压',
 pressure_hard:'硬壳顶压',
 pressure_crinkle:'铝罐折皱',
 pressure_soft:'绵密挤压',
 pressure_fragile:'临界紧绷',
 crack:'果皮开裂',
 burst:'爆汁压碎',
 burst_ceramic:'陶瓷碎裂 · 硬币叮当',
 burst_can:'铝罐压扁',
 burst_glass:'玻璃高频碎裂',
 burst_ice:'冰块炸裂',
 burst_egg:'蛋壳轻裂',
 burst_squish:'软弹压实',
 burst_puncture:'尖刺扎破',
 burst_blocks:'拼块四散爆裂',
 burst_metal:'金属机芯崩碎',
 pop:'气泡啵啵爆破',
 bottom:'压到底',
 buy:'解锁物品',
 test:'轻震 · 重震'
}
function App(){
 useKeepAwake()
 const [local,change]=useState(false),[online,setOnline]=useState(false),[enabled,toggle]=useState(true)
 const [report,setReport]=useState('等待下压')
 const timers=useRef(new Set()).current
 const active=useRef(true)
 function clear(){for(const id of timers)clearTimeout(id);timers.clear()}
 function play(type){
  if(!active.current||!Object.hasOwn(signals,type)||AppState.currentState==='background')return
  if(type.startsWith('burst')||type==='test')clear()
  for(let [ms,style] of signals[type]){
   const id=setTimeout(()=>{
    timers.delete(id)
    if(active.current)H.impactAsync(style).catch(()=>setReport('触感调用失败'))
   },ms)
   timers.add(id)
  }
  if(!local)setReport(labels[type]||type)
 }
 useEffect(()=>{
  let done=false,ws,retry
  function connect(){
   if(done||local||!active.current||AppState.currentState==='background')return
   ws=new WebSocket(receiver)
   ws.onopen=()=>{if(!done)setOnline(true)}
   ws.onmessage=e=>{if(!done)play(e.data)}
   ws.onclose=()=>{if(done)return;setOnline(false);retry=setTimeout(connect,1600)}
   ws.onerror=()=>ws.close()
  }
  connect()
  const sub=AppState.addEventListener('change',s=>{
   if(s==='background'){clear();ws?.close()}
   if(s==='active'&&(!ws||ws.readyState===3)){clearTimeout(retry);connect()}
  })
  return ()=>{done=true;clearTimeout(retry);clear();sub.remove();ws?.close();setOnline(false)}
 },[local,enabled])
 function tab(title,onPress,on=false){
  return <Pressable style={[styles.tab,on&&styles.selected]} onPress={onPress}><Text style={{color:on?'#211600':'white',fontWeight:'700',fontSize:16}}>{title}</Text></Pressable>
 }
 function mode(v){if(v===local)return;active.current=true;toggle(true);change(v);setReport('等待下压')}
 return <View style={styles.root}>
  <View style={styles.row}>{tab('联动电脑',()=>mode(false),!local)}{tab('手机试玩',()=>mode(true),local)}</View>
  {local?<WebView style={{flex:1,backgroundColor:'#141619'}} source={source} originWhitelist={['*']} scrollEnabled={false} allowsInlineMediaPlayback onMessage={e=>play(e.nativeEvent.data)}/>:
   <View style={styles.main}>
    <Text style={{color:online?'#77edaa':'#ffc537',fontSize:17}}>{!enabled?'震动已关闭':online?'●  已连接电脑':'正在连接电脑…'}</Text>
    <Text style={{fontSize:34,color:'white',fontWeight:'900',marginVertical:24,textAlign:'center',paddingHorizontal:20}}>{report}</Text>
    <Text style={{fontSize:15,color:'#afb7c5',marginBottom:50}}>保持此页打开，在电脑上长按下压</Text>
    <View style={styles.row}>{tab(enabled?'关闭震动':'开启震动',()=>{clear();active.current=!enabled;toggle(!enabled)})}
    {tab('测试震动',()=>{active.current=true;toggle(true);play('test')},true)}</View>
   </View>}
 </View>
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:'#121518',paddingTop:Platform.OS==='ios'?62:38,paddingBottom:26},
 main:{flex:1,alignItems:'center',justifyContent:'center'},
 row:{flexDirection:'row',justifyContent:'center',gap:10,paddingBottom:10},
 tab:{backgroundColor:'#30343b',borderRadius:14,paddingHorizontal:24,paddingVertical:13},
 selected:{backgroundColor:'#ffc134'}
})
registerRootComponent(App)
