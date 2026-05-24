/**
 * Hook personalizado para bloquear la navegación en React Router v6
 * cuando se usa <BrowserRouter> clásico.
 */
import { useEffect, useContext, useCallback } from 'react';
import { UNSAFE_NavigationContext as NavigationContext } from 'react-router-dom';

export function usePrompt(message: string, when: boolean) {
    const { navigator } = useContext(NavigationContext);

    // 1. Bloqueo de Navegación Interna (React Router)
    useEffect(() => {
        if (!when) return;

        // "push" es la función que usa React Router para cambiar de página
        const originalPush = (navigator as any).push;

        // Interceptamos la función push
        (navigator as any).push = (...args: any[]) => {
            const result = window.confirm(message);
            if (result !== false) {
                // Si el usuario dice "Aceptar", dejamos pasar la navegación
                originalPush.apply(navigator, args);
            }
            // Si dice "Cancelar", no hacemos nada (se queda en la página)
        };

        return () => {
            // Restauramos la función original al desmontar
            (navigator as any).push = originalPush;
        };
    }, [navigator, message, when]);

    // 2. Bloqueo de Navegador (Cerrar Pestaña / F5)
    useEffect(() => {
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (when) {
                event.preventDefault();
                event.returnValue = message;
                return message;
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [message, when]);
}
