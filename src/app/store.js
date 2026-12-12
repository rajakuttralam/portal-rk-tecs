import { configureStore } from '@reduxjs/toolkit'
import resourcesReducer from '../features/resources/resourceSlice'
export const store = configureStore({ reducer: { resources: resourcesReducer } })
