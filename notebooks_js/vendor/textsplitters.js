import{a as C}from"./chunks/chunk-2WXHJTWH.js";import{a as y}from"./chunks/chunk-EFCUJO2Z.js";import{b as O}from"./chunks/chunk-XG76B4PO.js";import"./chunks/chunk-GPR3ZBHK.js";import"./chunks/chunk-CAJ6BREB.js";import"./chunks/chunk-MELHMEKI.js";import"./chunks/chunk-TKFMAT3L.js";import"./chunks/chunk-VUPNVS23.js";import"./chunks/chunk-H6R4SFA4.js";import"./chunks/chunk-V3WNYYLC.js";import"./chunks/chunk-WSYWZAVF.js";import"./chunks/chunk-UVOUJKLU.js";import"./chunks/chunk-3BZCTNWR.js";import"./chunks/chunk-WEXYLWCM.js";import"./chunks/chunk-OP4K5FT6.js";import{a as h}from"./chunks/chunk-GKC6DG4L.js";var S=class extends C{static{h(this,"TextSplitter")}lc_namespace=["langchain","document_transformers","text_splitters"];chunkSize=1e3;chunkOverlap=200;keepSeparator=!1;lengthFunction;constructor(n){if(super(n),this.chunkSize=n?.chunkSize??this.chunkSize,this.chunkOverlap=n?.chunkOverlap??this.chunkOverlap,this.keepSeparator=n?.keepSeparator??this.keepSeparator,this.lengthFunction=n?.lengthFunction??(e=>e.length),this.chunkOverlap>=this.chunkSize)throw new Error("Cannot have chunkOverlap >= chunkSize")}async transformDocuments(n,e={}){return this.splitDocuments(n,e)}splitOnSeparator(n,e){let s;if(e)if(this.keepSeparator){let t=e.replace(/[/\-\\^$*+?.()|[\]{}]/g,"\\$&");s=n.split(new RegExp(`(?=${t})`))}else s=n.split(e);else s=n.split("");return s.filter(t=>t!=="")}async createDocuments(n,e=[],s={}){let t=e.length>0?e:[...Array(n.length)].map(()=>({})),{chunkHeader:r="",chunkOverlapHeader:o="(cont'd) ",appendChunkOverlapHeader:p=!1}=s,c=new Array;for(let l=0;l<n.length;l+=1){let i=n[l],a=1,w=null,k=-1;for(let m of await this.splitText(i)){let g=r,u=i.indexOf(m,k+1);if(w===null){let f=this.numberOfNewLines(i,0,u);a+=f}else{let f=k+w.length;if(f<u){let x=this.numberOfNewLines(i,f,u);a+=x}else if(f>u){let x=this.numberOfNewLines(i,u,f);a-=x}p&&(g+=o)}let b=this.numberOfNewLines(m),T=t[l].loc&&typeof t[l].loc=="object"?{...t[l].loc}:{};T.lines={from:a,to:a+b};let L={...t[l],loc:T};g+=m,c.push(new y({pageContent:g,metadata:L})),a+=b,w=m,k=u}}return c}numberOfNewLines(n,e,s){return(n.slice(e,s).match(/\n/g)||[]).length}async splitDocuments(n,e={}){let s=n.filter(o=>o.pageContent!==void 0),t=s.map(o=>o.pageContent),r=s.map(o=>o.metadata);return this.createDocuments(t,r,e)}joinDocs(n,e){let s=n.join(e).trim();return s===""?null:s}async mergeSplits(n,e){let s=[],t=[],r=0;for(let p of n){let c=await this.lengthFunction(p);if(r+c+t.length*e.length>this.chunkSize&&(r>this.chunkSize&&console.warn(`Created a chunk of size ${r}, +
which is longer than the specified ${this.chunkSize}`),t.length>0)){let l=this.joinDocs(t,e);for(l!==null&&s.push(l);r>this.chunkOverlap||r+c+t.length*e.length>this.chunkSize&&r>0;)r-=await this.lengthFunction(t[0]),t.shift()}t.push(p),r+=c}let o=this.joinDocs(t,e);return o!==null&&s.push(o),s}},z=class extends S{static{h(this,"CharacterTextSplitter")}static lc_name(){return"CharacterTextSplitter"}separator=`

`;constructor(n){super(n),this.separator=n?.separator??this.separator}async splitText(n){let e=this.splitOnSeparator(n,this.separator);return this.mergeSplits(e,this.keepSeparator?"":this.separator)}},_=["cpp","go","java","js","php","proto","python","rst","ruby","rust","scala","swift","markdown","latex","html","sol"],d=class v extends S{static{h(this,"RecursiveCharacterTextSplitter")}static lc_name(){return"RecursiveCharacterTextSplitter"}separators=[`

`,`
`," ",""];constructor(e){super(e),this.separators=e?.separators??this.separators,this.keepSeparator=e?.keepSeparator??!0}async _splitText(e,s){let t=[],r=s[s.length-1],o;for(let i=0;i<s.length;i+=1){let a=s[i];if(a===""){r=a;break}if(e.includes(a)){r=a,o=s.slice(i+1);break}}let p=this.splitOnSeparator(e,r),c=[],l=this.keepSeparator?"":r;for(let i of p)if(await this.lengthFunction(i)<this.chunkSize)c.push(i);else{if(c.length){let a=await this.mergeSplits(c,l);t.push(...a),c=[]}if(!o)t.push(i);else{let a=await this._splitText(i,o);t.push(...a)}}if(c.length){let i=await this.mergeSplits(c,l);t.push(...i)}return t}async splitText(e){return this._splitText(e,this.separators)}static fromLanguage(e,s){return new v({...s,separators:v.getSeparatorsForLanguage(e)})}static getSeparatorsForLanguage(e){if(e==="cpp")return[`
class `,`
void `,`
int `,`
float `,`
double `,`
if `,`
for `,`
while `,`
switch `,`
case `,`

`,`
`," ",""];if(e==="go")return[`
func `,`
var `,`
const `,`
type `,`
if `,`
for `,`
switch `,`
case `,`

`,`
`," ",""];if(e==="java")return[`
class `,`
public `,`
protected `,`
private `,`
static `,`
if `,`
for `,`
while `,`
switch `,`
case `,`

`,`
`," ",""];if(e==="js")return[`
function `,`
const `,`
let `,`
var `,`
class `,`
if `,`
for `,`
while `,`
switch `,`
case `,`
default `,`

`,`
`," ",""];if(e==="php")return[`
function `,`
class `,`
if `,`
foreach `,`
while `,`
do `,`
switch `,`
case `,`

`,`
`," ",""];if(e==="proto")return[`
message `,`
service `,`
enum `,`
option `,`
import `,`
syntax `,`

`,`
`," ",""];if(e==="python")return[`
class `,`
def `,`
	def `,`

`,`
`," ",""];if(e==="rst")return[`
===
`,`
---
`,`
***
`,`
.. `,`

`,`
`," ",""];if(e==="ruby")return[`
def `,`
class `,`
if `,`
unless `,`
while `,`
for `,`
do `,`
begin `,`
rescue `,`

`,`
`," ",""];if(e==="rust")return[`
fn `,`
const `,`
let `,`
if `,`
while `,`
for `,`
loop `,`
match `,`
const `,`

`,`
`," ",""];if(e==="scala")return[`
class `,`
object `,`
def `,`
val `,`
var `,`
if `,`
for `,`
while `,`
match `,`
case `,`

`,`
`," ",""];if(e==="swift")return[`
func `,`
class `,`
struct `,`
enum `,`
if `,`
for `,`
while `,`
do `,`
switch `,`
case `,`

`,`
`," ",""];if(e==="markdown")return[`
## `,`
### `,`
#### `,`
##### `,`
###### `,"```\n\n",`

***

`,`

---

`,`

___

`,`

`,`
`," ",""];if(e==="latex")return[`
\\chapter{`,`
\\section{`,`
\\subsection{`,`
\\subsubsection{`,`
\\begin{enumerate}`,`
\\begin{itemize}`,`
\\begin{description}`,`
\\begin{list}`,`
\\begin{quote}`,`
\\begin{quotation}`,`
\\begin{verse}`,`
\\begin{verbatim}`,`
\\begin{align}`,"$$","$",`

`,`
`," ",""];if(e==="html")return["<body>","<div>","<p>","<br>","<li>","<h1>","<h2>","<h3>","<h4>","<h5>","<h6>","<span>","<table>","<tr>","<td>","<th>","<ul>","<ol>","<header>","<footer>","<nav>","<head>","<style>","<script>","<meta>","<title>"," ",""];if(e==="sol")return[`
pragma `,`
using `,`
contract `,`
interface `,`
library `,`
constructor `,`
type `,`
function `,`
event `,`
modifier `,`
error `,`
struct `,`
enum `,`
if `,`
for `,`
while `,`
do while `,`
assembly `,`

`,`
`," ",""];throw new Error(`Language ${e} is not supported.`)}},D=class extends S{static{h(this,"TokenTextSplitter")}static lc_name(){return"TokenTextSplitter"}encodingName;allowedSpecial;disallowedSpecial;tokenizer;constructor(n){super(n),this.encodingName=n?.encodingName??"gpt2",this.allowedSpecial=n?.allowedSpecial??[],this.disallowedSpecial=n?.disallowedSpecial??"all"}async splitText(n){this.tokenizer||(this.tokenizer=await O(this.encodingName));let e=[],s=this.tokenizer.encode(n,this.allowedSpecial,this.disallowedSpecial),t=0;for(;t<s.length;){t>0&&(t-=this.chunkOverlap);let r=Math.min(t+this.chunkSize,s.length),o=s.slice(t,r);e.push(this.tokenizer.decode(o)),t=r}return e}},N=class extends d{static{h(this,"MarkdownTextSplitter")}constructor(n){super({...n,separators:d.getSeparatorsForLanguage("markdown")})}},F=class extends d{static{h(this,"LatexTextSplitter")}constructor(n){super({...n,separators:d.getSeparatorsForLanguage("latex")})}};export{z as CharacterTextSplitter,F as LatexTextSplitter,N as MarkdownTextSplitter,d as RecursiveCharacterTextSplitter,_ as SupportedTextSplitterLanguages,S as TextSplitter,D as TokenTextSplitter};
