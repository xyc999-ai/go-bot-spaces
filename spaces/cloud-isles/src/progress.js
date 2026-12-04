const TYPES=new Set(['grass','wood','stone','leaves','glow']);
export function sanitizeProgress(value={}){
  const edits=[];
  if(Array.isArray(value.edits))for(const row of value.edits.slice(0,2500)){
    if(!Array.isArray(row)||row.length!==2)continue;
    const [key,type]=row,p=String(key).split(',').map(Number);
    if(p.length!==3||!p.every(Number.isInteger)||Math.abs(p[0])>32||Math.abs(p[2])>32||p[1]<-10||p[1]>36)continue;
    if(type!==null&&!TYPES.has(type))continue;
    edits.push([p.join(','),type]);
  }
  return {
    edits,found:Array.isArray(value.found)?[...new Set(value.found.filter(s=>typeof s==='string'))].slice(0,8):[],
    player:Array.isArray(value.player)&&value.player.length===3&&value.player.every(Number.isFinite)?value.player:null,
    time:['day','sunset','night'].includes(value.time)?value.time:'day',
    view:value.view==='first'?'first':'third',
  };
}
// One serialized writer keeps late network replies from overwriting newer edits.
export function createProgressStore({read,write,onStatus=()=>{},delay=450}){
  let base={},ready=false,pending=null,saving=null,timer=null,failed=false;
  const clone=value=>JSON.parse(JSON.stringify(value));
  function status(value){onStatus(value);}
  async function load(){
    status('loading');
    try{const result=await read();base=result&&typeof result==='object'&&!Array.isArray(result)?result:{};ready=true;failed=false;status('saved');return sanitizeProgress(base);}
    catch(error){ready=false;status('load-error');throw error;}
  }
  async function flush(){
    clearTimeout(timer);
    if(!ready||failed)return false;
    if(saving)return saving;
    saving=(async()=>{
      while(pending){
        const next=pending;pending=null;status('saving');
        try{await write({...base,...next});base={...base,...next};}
        catch(error){pending=pending||next;failed=true;status('save-error');return false;}
      }
      status('saved');return true;
    })();
    try{return await saving;}finally{saving=null;}
  }
  return {load,flush,
    queue(value){if(!ready)return;pending=clone(value);status('dirty');clearTimeout(timer);if(!failed)timer=setTimeout(()=>flush(),delay);},
    retry(){failed=false;return flush();},
    get ready(){return ready;},get dirty(){return !!pending||!!saving;},
  };
}
