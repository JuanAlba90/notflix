(function(w,d){
"use strict";
function byId(id){return d.getElementById(id);}
function notifyInput(input){
 var event=d.createEvent("HTMLEvents");
 event.initEvent("input",true,false);
 input.dispatchEvent(event);
}
function removeLastWord(value){
 return value.replace(/\\S+\\s*$/,"");
}
function init(){
 var root=byId("tv-keyboard-keys"),input=byId("search-input"),search=byId("search-button");
 if(!root||!input||root.getAttribute("data-ready")==="1")return;
 root.setAttribute("data-ready","1");
 var keys=[
  "A","B","C","D","E","F",
  "G","H","I","J","K","L",
  "M","N","Ñ","O","P","Q",
  "R","S","T","U","V","W",
  "X","Y","Z","1","2","3",
  "4","5","6","7","8","9",
  "0","-","_",".",",","@",
  "ESPACIO","BORRAR","⌫","LIMPIAR","BUSCAR",""
 ];
 function press(action,value){
  if(action==="character"){input.value+=value;}
  else if(action==="space"){input.value+=" ";}
  else if(action==="delete-word"){input.value=removeLastWord(input.value);}
  else if(action==="backspace"){input.value=input.value.substring(0,input.value.length-1);}
  else if(action==="clear"){input.value="";}
  else if(action==="submit"){if(search)search.click();return;}
  notifyInput(input);
 }
 for(var rowIndex=0;rowIndex<8;rowIndex++){
  var row=d.createElement("div");
  row.className="tv-key-row";
  for(var colIndex=0;colIndex<6;colIndex++){
   var label=keys[rowIndex*6+colIndex];
   if(!label){
    var empty=d.createElement("span");
    empty.className="tv-key tv-key-empty";
    empty.setAttribute("aria-hidden","true");
    row.appendChild(empty);
    continue;
   }
   var button=d.createElement("button");
   button.type="button";
   button.className="tv-key";
   button.textContent=label;
   if(label==="ESPACIO"){
    button.className+=" tv-key-action";
    button.setAttribute("aria-label","Espacio");
    button.addEventListener("click",function(){press("space");});
   }else if(label==="BORRAR"){
    button.className+=" tv-key-action";
    button.setAttribute("aria-label","Borrar palabra anterior");
    button.addEventListener("click",function(){press("delete-word");});
   }else if(label==="⌫"){
    button.className+=" tv-key-action";
    button.setAttribute("aria-label","Borrar último carácter");
    button.addEventListener("click",function(){press("backspace");});
   }else if(label==="LIMPIAR"){
    button.className+=" tv-key-action";
    button.setAttribute("aria-label","Limpiar búsqueda");
    button.addEventListener("click",function(){press("clear");});
   }else if(label==="BUSCAR"){
    button.className+=" tv-key-action";
    button.setAttribute("aria-label","Buscar");
    button.addEventListener("click",function(){press("submit");});
   }else{
    button.setAttribute("data-key-value",label);
    button.addEventListener("click",function(){press("character",this.getAttribute("data-key-value"));});
   }
   row.appendChild(button);
  }
  root.appendChild(row);
 }
 var oldActions=d.querySelector(".tv-keyboard-actions");
 if(oldActions)oldActions.setAttribute("aria-hidden","true");
 input.addEventListener("keydown",function(e){
  if((e.keyCode||e.which)===13&&search){search.click();e.preventDefault();}
 });
 if(w.NotflixRemote)w.NotflixRemote.refresh();
}
if(d.readyState==="complete"||d.readyState==="interactive")init();
else w.addEventListener("load",init);
}(window,document));
