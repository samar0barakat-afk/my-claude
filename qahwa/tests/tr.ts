import * as T from "./tawla.js";
const b=T.START();
console.log(!!T.replay(b,0,[3,1],[[7,4],[5,4]]), !!T.replay(b,0,[3,1],[[5,4],[7,4]]), T.replay(b,0,[3,1],[[7,4]]), T.replay(b,0,[3,1],[[7,3],[5,4]]));
