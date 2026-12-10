import { createContext, useContext } from 'react'
import { DESCANSO_POR_DEFECTO } from '../../domain/rutina'

// Descanso por defecto de la rutina abierta, para las tarjetas y resúmenes
// que muestran el descanso de una serie que no lleva uno propio.
export const DescansoRutina = createContext(DESCANSO_POR_DEFECTO)
export const useDescansoRutina = () => useContext(DescansoRutina)
