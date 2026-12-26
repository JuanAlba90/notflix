(function(w,d){
"use strict";
function byId(id){return d.getElementById(id);}
function init(){var root=byId("tv-keyboard-keys"),input=byId("search-input"),search=byId("search-button");if(!root||!input)return;
var rows=["1234567890","ABCDEFGHIJ","KLMNOPQRST","UVWXYZ"];
function add(label,value){var b=d.createElement("button");b.type="button";b.className="tv-key";b.textContent=label;b.setAttribute("data-key-value",value);b.addEventListener("click",function(){input.value+=value;input.focus();});root.appendChild(b);}
rows.forEach(function(row){var line=d.createElement("div");line.className="tv-key-row";for(var i=0;i<row.length;i++){var b=d.createElement("button");b.type="button";b.className="tv-key";b.textContent=row.charAt(i);b.setAttribute("data-key-value",row.charAt(i).toLowerCase());b.addEventListener("click",function(){input.value+=this.getAttribute("data-key-value");});line.appendChild(b);}root.appendChild(line);});
var actions=d.querySelectorAll("[data-key-action]");for(var j=0;j<actions.length;j++){actions[j].addEventListener("click",function(){var action=this.getAttribute("data-key-action");if(action==="space")input.value+=" ";else if(action==="backspace")input.value=input.value.substring(0,input.value.length-1);else if(action==="clear")input.value="";else if(action==="submit"&&search)search.click();});}
input.addEventListener("keydown",function(e){if((e.keyCode||e.which)===13&&search){search.click();e.preventDefault();}});
if(w.NotflixRemote)w.NotflixRemote.refresh();}
if(d.readyState==="complete"||d.readyState==="interactive")init();else w.addEventListener("load",init);
}(window,document));
