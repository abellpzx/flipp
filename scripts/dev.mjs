import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {extname} from "node:path";
import {archivosWeb,raiz} from "./recursos.mjs";

const tipos={".js":"text/javascript",".json":"application/json",".jsonc":"application/json",
  ".css":"text/css",".html":"text/html",".txt":"text/plain",".svg":"image/svg+xml",".png":"image/png"};
const rutas=new Set(archivosWeb());
const base=process.argv.includes("--build") ? new URL("Flipp-publicar/",raiz) : raiz;
const puerto=Number(process.env.PORT??8080);
createServer(async (req,res)=>{
  try {
    let ruta=new URL(req.url,"http://localhost").pathname.slice(1);
    if (ruta==="admin") return res.writeHead(302,{Location:"/admin/"}).end();
    if (ruta.endsWith("/") || !ruta) ruta+="index.html";
    if (!rutas.has(ruta)) return res.writeHead(404).end();
    const datos=await readFile(new URL(ruta,base));
    res.writeHead(200,{"Content-Type":tipos[extname(ruta)],"Cache-Control":"no-store"}).end(datos);
  } catch { res.writeHead(404).end(); }
}).listen(puerto,"127.0.0.1",()=>console.log("Flipp en http://127.0.0.1:"+puerto+"/ y /admin/"));
