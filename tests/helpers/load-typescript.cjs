const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
module.exports=function load(file){
 const resolved=path.resolve(file),m=new Module(resolved,module);m.filename=resolved;m.paths=module.paths;
 const native=m.require.bind(m);m.require=id=>id.startsWith('./')?load(path.resolve(path.dirname(resolved),id+'.ts')):native(id);
 m._compile(ts.transpileModule(fs.readFileSync(resolved,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,resolved);return m.exports;
};
