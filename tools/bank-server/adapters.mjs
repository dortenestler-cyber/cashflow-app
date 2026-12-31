import bank from '../../js/09b-bank-test.js'
export const profiles=Object.freeze({
  detailed:Object.freeze({name:'Mock Bank', project(rows,start,end){
    return bank.reconcile(rows,[],start,end).map(({merchant,day,amount,currency,result})=>{
      if(typeof merchant!=='string'||merchant.length>140||typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))throw Error('invalid')
      return {merchant,day:typeof day==='string'?day.slice(0,10):null,amount,currency,result}
    })
  }}),
  sparse:Object.freeze({name:'Mock Sparse', project(rows,start,end){
    // Do not infer direction, merchant, identity, status or duplicates.
    return rows.map(({transaction_amount,booking_date})=>{
      const {amount,currency}=transaction_amount
      if(typeof amount!=='string'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(amount)||
         typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency)||
         typeof booking_date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(booking_date)||
         new Date(booking_date).toISOString().slice(0,10)!==booking_date)throw Error('invalid')
      return {amount:Math.round(Number(amount)*100),currency,day:booking_date,result:'Manuell prüfen'}
    }).filter(x=>x.day>=start&&x.day<=end)
  }})
})
