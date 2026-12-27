(function(w,d){
"use strict";
function byId(id){return d.getElementById(id);}
function notifyInput(input){var event=d.createEvent("HTMLEvents");event.initEvent("input",true,false);input.dispatchEvent(event);}
function icon(name){
 if(name==="backspace")return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5H20V19H9L3 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m12 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m16 16 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
}
function init(){
 var root=byId("tv-keyboard-keys"),input=byId("search-input"),search=byId("search-button");
 if(!root||!input||root.getAttribute("data-ready")==="1")return;
 root.setAttribute("data-ready","1");
 var rows=["ABCDEFGHIJKLM","NOPQRSTUVWXYZ","1234567890"];
 rows.forEach(function(row){var line=d.createElement("div");line.className="tv-key-row tv-key-row-"+root.children.length;for(var i=0;i<row.length;i++){var value=row.charAt(i).toLowerCase(),b=d.createElement("button");b.type="button";b.className="tv-key";b.textContent=row.charAt(i);b.setAttribute("data-key-value",value);b.addEventListener("click",function(){input.value+=this.getAttribute("data-key-value");notifyInput(input);});line.appendChild(b);}root.appendChild(line);});
 var actions=d.querySelectorAll("[data-key-action]");
 for(var j=0;j<actions.length;j++){(function(button){var action=button.getAttribute("data-key-action");if(action==="backspace"||action==="submit"){button.innerHTML=icon(action);}button.setAttribute("aria-label",action==="backspace"?"Borrar último carácter":action==="submit"?"Buscar":action==="clear"?"Borrar todo":"Espacio");button.addEventListener("click",function(){if(action==="space"){input.value+=" ";notifyInput(input);}else if(action==="backspace"){input.value=input.value.substring(0,input.value.length-1);notifyInput(input);}else if(action==="clear"){input.value="";notifyInput(input);}else if(action==="submit"&&search)search.click();});}(actions[j]));}
 input.addEventListener("keydown",function(e){if((e.keyCode||e.which)===13&&search){search.click();e.preventDefault();}});
 if(w.NotflixRemote)w.NotflixRemote.refresh();
}
if(d.readyState==="complete"||d.readyState==="interactive")init();else w.addEventListener("load",init);
}(window,document));