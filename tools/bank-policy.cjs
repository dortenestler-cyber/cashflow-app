// Executable policy model for isolated tests only. No HTTP listener or credentials.
// The verifier represents a trusted server auth service, never an input claim.
module.exports=function policy({verify,clock,origin,nonce}){
 const states=new Map(),grants=new Map()
 function session(req){
   const user=verify(req.session)
   if(!user?.id||!(user.expires>clock())||!origin||req.origin!==origin||req.method!=='POST')throw Error('denied')
   return user.id
 }
 return {
   begin(req){
     const id=session(req),state=nonce()
     states.set(state,{id,session:req.session,until:clock()+300000})
     return state
   },
   // Called internally after provider validation. Account comes from verified session.
   finish(req,state,provider){
     const id=session(req),s=states.get(state)
     if(!s||s.id!==id||s.session!==req.session||s.until<=clock())throw Error('denied')
     states.delete(state)
     if(!provider?.account||!(provider.expires>clock()))throw Error('denied')
     grants.set(id,{...provider,session:req.session})
   },
   access(req){
     const id=session(req),g=grants.get(id)
     if(req.op==='revoke'){
       grants.delete(id)
       for(const [k,v] of states)if(v.id===id)states.delete(k)
       return
     }
     if(req.op!=='transactions'||!g||g.session!==req.session||!(g.expires>clock())||
        Object.keys(req).some(k=>!['op','session','origin','method'].includes(k)))throw Error('denied')
     return g.account
   }
 }
}
