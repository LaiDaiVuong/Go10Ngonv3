import React from 'react';
export default function StarBurst(){
 return <span className="sv-burst" aria-hidden>{Array.from({length:10},(_,i)=>
   <i key={i} style={{transform:'rotate('+36*i+'deg)'}}><b>★</b></i>)}</span>
}
