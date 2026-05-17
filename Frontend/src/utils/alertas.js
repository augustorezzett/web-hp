import Swal from 'sweetalert2';

// Configuración base para la ventanita branded RECTANGULAR, COMPACTA y SIN PARPADEO
const HpBrandSwal = Swal.mixin({
  position: 'center',
  background: 'transparent', // Se deja en transparente porque el CSS global inyecta el blanco
  color: '#1e293b',
  backdrop: 'rgba(15, 23, 42, 0.4)', 
  width: '20rem', 
  customClass: {
    // Se quitaron las clases de borde de Tailwind; ahora el control total lo tiene hp-brand-border
    popup: 'hp-brand-border rounded-xl shadow-2xl p-4', 
    title: 'font-black uppercase tracking-tight text-slate-800 text-base mb-1.5 pt-1', 
    htmlContainer: 'text-[11px] text-slate-500 font-bold m-0 p-0', 
    confirmButton: 'font-black tracking-widest text-[9px] uppercase rounded px-5 py-2 shadow-md outline-none cursor-pointer', 
    cancelButton: 'font-black tracking-widest text-[9px] uppercase rounded px-5 py-2 text-slate-600 hover:bg-slate-50 outline-none cursor-pointer', 
    actions: 'gap-2 mt-4', 
    icon: 'text-xs scale-75 border-0' 
  },
  confirmButtonColor: '#1860FA', 
  cancelButtonColor: '#e2e8f0', 
});

// Alerta sutil asíncrona
export const mostrarAlerta = (titulo, mensaje, icono = 'info') => {
  return HpBrandSwal.fire({
    title: titulo,
    text: mensaje,
    icon: icono,
    confirmButtonText: 'ENTENDIDO',
    timer: 2500, 
    timerProgressBar: true,
  });
};

// Alerta de confirmación asíncrona
export const mostrarConfirmacion = (titulo, mensaje, textoConfirmar = 'CONFIRMAR', esPeligro = false) => {
  return HpBrandSwal.fire({
    title: titulo,
    text: mensaje,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: textoConfirmar,
    confirmButtonColor: esPeligro ? '#D82727' : '#1860FA', 
    cancelButtonText: 'CANCELAR',
  });
};