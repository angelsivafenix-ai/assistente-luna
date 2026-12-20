/* ==========================================
   LUNA - Data/fuso (reexporta o núcleo compartilhado)
   ==========================================
   A implementação vive em shared/luna-core.cjs — a mesma usada pelo
   worker Cloudflare (fonte única, evita divergência). Este arquivo só
   reexporta para manter os require('./datetime.js') existentes no server
   e nos testes funcionando.
   ========================================== */

'use strict';

module.exports = require('../shared/luna-core.cjs');
