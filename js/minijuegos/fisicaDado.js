// Física del dado: un cubo rígido de medio lado 1 con las esquinas redondeadas (radio .3)
// que cae, rebota, roza y rueda sobre la mesa, situada en y = 0. Solo usa sumas, productos
// y raíces, así que cada lanzamiento sale idéntico en todos los navegadores.
const radio=.3, brazo=1-radio, inercia=1.5, gravedad=34, paso=1/600, porCuadro=5;
const agarre=.42, rebote=.42;

// El dado siempre sale desde su sitio, con la f. hacia arriba: solo cambian la velocidad
// (x, y, z) y el giro (x, y, z). Son lanzamientos elegidos entre cientos de miles porque
// no salen de la pantalla. Hay cuatro por número, del uno al seis, y dos finales: en el
// normal rueda y se para; en el de suspense se queda casi en equilibrio sobre un canto.
export const lanzamientos={
  normal:[
    [[-1.7,10.69,-1.59,-9.2,-4.66,-11.99],[1.11,10.45,-1.32,10.51,-4.52,-10.14],[-1.86,10.74,-2.89,-9.99,-3.31,-10.13],[-3.48,9.7,-1.33,-10.9,-5.83,-4.55]],
    [[.93,10.99,2.26,9.88,-5.43,3.28],[.04,10.26,-.62,7.94,-4.53,-11.92],[-1.38,10.35,-1.66,7.54,-3.74,-12.64],[1.72,10.61,.42,10.86,-5.04,3.01]],
    [[-.31,9.74,-.06,1.98,-5.89,-12.02],[1.36,10.12,-1.83,3.84,-5.24,-10.8],[2.05,10.55,-1.98,4.55,-5.57,-9.58],[.26,10.89,-1.25,3.21,-5.98,-10.01]],
    [[.97,12.73,2.1,-8.81,5.58,-10.13],[2.31,13.17,2.38,-10.58,2.64,-4.13],[1.71,9.7,.78,10.94,-5.54,4.11],[2.33,10.96,2.72,-10.54,3.68,-10.41]],
    [[1.49,10.37,.12,-8.76,5.46,-7.44],[-3.93,10.7,-.34,10.67,5.89,-12.89],[-3.19,11.02,.3,10.34,4.29,-12.67],[1.38,10.31,.13,-9.4,5.97,-6.17]],
    [[-3.86,11.18,-.84,9.85,5.66,-11.25],[.86,9.62,.11,8.74,1.89,-9.66],[-1.78,10.06,-1.4,5.04,4.78,-10.75],[-.3,9.88,-.66,5.93,-3.27,-10.44]]
  ],
  suspense:[
    [[-.41,9.82,2.14,-7.36,-1.11,-10.52],[-.45,11.73,-2.64,7.81,1.44,-2.01],[-1.39,12.01,-1.38,2.19,1.72,-8.37],[-1.1,11.18,-.9,7.47,-3.9,-1.47]],
    [[2.06,11.43,.26,2.26,2.8,4.52],[-.72,11.84,.83,-4.29,-1.63,-9.59],[-1.67,11.92,.52,-10.05,3.3,-1.36],[-1.77,10.06,-.37,5.23,.92,.35]],
    [[-.25,12.33,-1.43,1.96,.42,-6.03],[-2.02,10.97,-.93,-10.65,-3.31,-2.09],[.07,11.69,-1.03,9.79,3.37,-12.53],[.75,12.15,.87,-.34,.7,-6.18]],
    [[-2.72,9.79,-1.13,8.39,-.76,-9.47],[-.85,11.16,-1.87,-6.36,2.68,-4.9],[1.62,9.66,-1.16,.85,-4.9,-10.73],[.72,10.26,-2.96,3.72,-4.25,-7.46]],
    [[-2.25,13.1,-.22,-2.93,1.84,-4.08],[-.96,11.73,-1.53,-3.76,-.59,-4.89],[.23,10.66,-1.16,-6.14,-2.52,1.37],[.59,11.7,-2.78,-2.84,1.04,-6.83]],
    [[-1.34,11.36,1.37,-7.89,-2.41,-10.73],[-.36,9.54,2.22,5.61,2.29,-11.19],[.53,11.55,.02,3.61,-.83,4.86],[.37,11.26,-.99,-9.29,2.68,-8.36]]
  ]
};
const salida=[0,1.02,0], orientacion=[0,-.23344536,0,.97236992];

// Devuelve cuadros a 120 por segundo: posición, orientación, giro y fuerza del golpe.
export function simularDado([vx,vy,vz,wx,wy,wz]) {
  let [px,py,pz]=salida, [qx,qy,qz,qw]=orientacion;
  const cuadros=[];
  let quieto=0, golpe=0;
  for (let n=0;n<3000;n++) {
    if (n%porCuadro===0) {
      cuadros.push({p:[px,py,pz],q:[qx,qy,qz,qw],giro:Math.sqrt(wx*wx+wy*wy+wz*wz),golpe});
      golpe=0;
    }
    vy-=gravedad*paso;
    const m00=1-2*(qy*qy+qz*qz), m01=2*(qx*qy-qz*qw), m02=2*(qx*qz+qy*qw);
    const m10=2*(qx*qy+qz*qw), m11=1-2*(qx*qx+qz*qz), m12=2*(qy*qz-qx*qw);
    const m20=2*(qx*qz-qy*qw), m21=2*(qy*qz+qx*qw), m22=1-2*(qx*qx+qy*qy);
    const apoyos=[];
    let hondo=0;
    for (let i=0;i<8;i++) {
      const a=i&1?brazo:-brazo, b=i&2?brazo:-brazo, c=i&4?brazo:-brazo;
      const y=m10*a+m11*b+m12*c-radio, h=py+y;
      if (h>=0) continue;
      const x=m00*a+m01*b+m02*c, z=m20*a+m21*b+m22*c, v=vy+wz*x-wx*z;
      apoyos.push({x,y,z,sale:v<-1.2?-rebote*v:0,normal:0,roce:0});
      hondo=Math.min(hondo,h);
      if (v<-1.2) golpe=Math.max(golpe,-v);
    }
    if (apoyos.length) {
      for (let k=0;k<6;k++) for (const c of apoyos) {
        const {x,y,z}=c;
        const normal=Math.max(0,c.normal+(c.sale-(vy+wz*x-wx*z))/(1+inercia*(x*x+z*z))), j=normal-c.normal;
        c.normal=normal;
        vy+=j;
        wx-=inercia*z*j;
        wz+=inercia*x*j;
        const ux=vx+wy*z-wz*y, uz=vz+wx*y-wy*x, u=Math.sqrt(ux*ux+uz*uz);
        if (u<=1e-6) continue;
        const tx=ux/u, tz=uz/u, cx=y*tz, cy=z*tx-x*tz, cz=-y*tx;
        const f=Math.min(u/(1+inercia*(cx*cx+cy*cy+cz*cz)),Math.max(0,agarre*normal-c.roce));
        c.roce+=f;
        vx-=tx*f;
        vz-=tz*f;
        wx-=inercia*cx*f;
        wy-=inercia*cy*f;
        wz-=inercia*cz*f;
      }
      py-=hondo*.2;
      wx*=1-1.1*paso;
      wy*=1-2.2*paso;
      wz*=1-1.1*paso;
    }
    px+=vx*paso;
    py+=vy*paso;
    pz+=vz*paso;
    const h=.5*paso;
    const ax=qx+h*(wx*qw+wy*qz-wz*qy), ay=qy+h*(wy*qw+wz*qx-wx*qz);
    const az=qz+h*(wz*qw+wx*qy-wy*qx), aw=qw-h*(wx*qx+wy*qy+wz*qz);
    const l=1/Math.sqrt(ax*ax+ay*ay+az*az+aw*aw);
    qx=ax*l;
    qy=ay*l;
    qz=az*l;
    qw=aw*l;
    const energia=vx*vx+vy*vy+vz*vz+wx*wx+wy*wy+wz*wz;
    quieto=energia<.08 && Math.max(Math.abs(m10),Math.abs(m11),Math.abs(m12))>.9995 ? quieto+1 : 0;
    if (quieto>60) break;
  }
  return cuadros;
}
