import { Redirect } from 'expo-router';

/** El botón "+" abre el formulario encima de la pestaña actual; esta ruta solo le da su lugar en la barra. */
export default function AddRoute() {
  return <Redirect href={{ pathname: '/transaction-form', params: { type: 'gasto' } }} />;
}
