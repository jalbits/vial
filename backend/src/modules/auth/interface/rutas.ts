import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { permitir } from '../../../shared/auth/autorizacion.js';
import { verificarClave } from '../../../shared/auth/clave.js';
import { NOMBRE_ROL, ROLES } from '../../../shared/auth/roles.js';
import { USUARIOS_DEMO } from '../../../shared/auth/usuarios-demo.js';
import { problema } from '../../../shared/errors/catalogo.js';
import { validar } from '../../../shared/errors/validacion.js';

const esquemaLogin = z.strictObject({ usuario: z.string().trim().min(1, 'VIAL-OBLIG-01'), clave: z.string().min(1, 'VIAL-OBLIG-01') });

export function rutasAuth(app: FastifyInstance): void {
  app.post('/auth/login', async (req) => {
    const { usuario, clave } = validar(esquemaLogin, req.body);
    const u = USUARIOS_DEMO.find((x) => x.usuario === usuario);
    // Se verifica la clave aunque el usuario no exista para no revelar cuáles usuarios existen por el tiempo de respuesta
    const ok = verificarClave(clave, u?.hash ?? USUARIOS_DEMO[0]!.hash) && u !== undefined;
    if (!ok || !u) throw problema('VIAL-AUTH-02');
    const token = app.jwt.sign({ sub: u.usuario, rol: u.rol }, { expiresIn: '8h' });
    return { token, usuario: u.usuario, nombre: u.nombre, rol: u.rol, nombreRol: NOMBRE_ROL[u.rol] };
  });

  app.get('/auth/yo', { preHandler: permitir(...ROLES) }, (req) => {
    const u = USUARIOS_DEMO.find((x) => x.usuario === req.user.sub);
    return { usuario: req.user.sub, nombre: u?.nombre ?? req.user.sub, rol: req.user.rol, nombreRol: NOMBRE_ROL[req.user.rol] };
  });
}
