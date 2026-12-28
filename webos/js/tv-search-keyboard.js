(function(w,d){
"use strict";
function byId(id){return d.getElementById(id);}
function notifyInput(input){var event=d.createEvent("HTMLEvents");event.initEvent("input",true,false);input.dispatchEvent(event);}
function icon(name){
 if(name==="backspace")return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H20V19H9L3 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m12 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
 return "";
}
function init(){
 var root=byId("tv-keyboard-keys"),input=byId("search-input"),search=byId("search-button");
 if(!root||!input||root.getAttribute("data-ready")==="1")return;
 root.setAttribute("data-ready","1");
 /* Amazon-style layout: alphabet first, then numbers continue immediately. */
 var rows=["ABCDEF","GHIJKL","MNÑOPQ","RSTUVW","XYZ123","456789"];
 rows.forEach(function(row,index){
  var line=d.createElement("div");line.className="tv-key-row tv-key-row-"+(index+1);
  for(var i=0;i<row.length;i++){
   var value=row.charAt(i).toLowerCase(),b=d.createElement("button");
   b.type="button";b.className="tv-key";b.textContent=row.charAt(i);
   b.setAttribute("data-key-value",value);
   b.addEventListener("click",function(){input.value+=this.getAttribute("data-key-value");notifyInput(input);});
   line.appendChild(b);
  }
  root.appendChild(line);
 });
 var actions=d.querySelectorAll("[data-key-action]"),actionButtons={};
 for(var j=0;j<actions.length;j++)actionButtons[actions[j].getAttribute("data-key-action")]=actions[j];
 var last=d.createElement("div");last.className="tv-key-row tv-key-row-final";
 var zero=d.createElement("button");zero.type="button";zero.className="tv-key";zero.textContent="0";zero.setAttribute("data-key-value","0");
 zero.addEventListener("click",function(){input.value+="0";notifyInput(input);});last.appendChild(zero);
 if(actionButtons.space){actionButtons.space.className+=" tv-key-inline-action";actionButtons.space.textContent="Espacio";last.appendChild(actionButtons.space);}
 if(actionButtons.backspace){actionButtons.backspace.className+=" tv-key-inline-action";actionButtons.backspace.innerHTML=icon("backspace");last.appendChild(actionButtons.backspace);}
 root.appendChild(last);
 for(var k=0;k<actions.length;k++){
  (function(button){
   var action=button.getAttribute("data-key-action");
   button.setAttribute("aria-label",action==="backspace"?"Borrar":action==="submit"?"Buscar":"Espacio");
   button.addEventListener("click",function(){
    if(action==="space"){input.value+=" ";notifyInput(input);}
    else if(action==="backspace"){input.value=input.value.substring(0,input.value.length-1);notifyInput(input);}
    else if(action==="submit"&&search){search.click();}
   });
  }(actions[k]));
 }
 input.addEventListener("keydown",function(e){if((e.keyCode||e.which)===13&&search){search.click();e.preventDefault();}});
 if(w.NotflixRemote)w.NotflixRemote.refresh();
}
if(d.readyState==="complete"||d.readyState==="interactive")init();else w.addEventListener("load",init);
}(window,document));