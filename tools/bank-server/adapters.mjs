
export const profiles=Object.freeze({
  detailed:Object.freeze({name:'Mock Bank', project(rows,start,end){
    return rows.map(row=>{
      const merchant=row.creditor?.name??'',currency=row.transaction_amount?.currency
      const ref=row.entry_reference
      if(ref!=null&&(typeof ref!=='string'||ref.length>160))throw Error('invalid')
      if(typeof merchant!=='string'||merchant.length>140||typeof currency!=='string'||!/^[A-Z]{3}$/.test(currency))throw Error('invalid')
      const scalar=x=>typeof x==='string'&&x.length<=100?x:null
      return {entry_reference:ref,creditor:{name:merchant},transaction_date:scalar(row.transaction_date),
        booking_date:scalar(row.booking_date),transaction_amount:{amount:scalar(row.transaction_amount.amount),currency},
        status:scalar(row.status),credit_debit_indicator:scalar(row.credit_debit_indicator),
        merchant_category_code:scalar(row.merchant_category_code),bank_transaction_code:{description:scalar(row.bank_transaction_code?.description)}}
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
