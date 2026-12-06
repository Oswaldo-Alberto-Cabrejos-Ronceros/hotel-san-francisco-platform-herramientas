import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { PortalHuespedComponent } from './features/portal-huesped/portal-huesped.component';
import { TableroRecepcionComponent } from './features/tablero-recepcion/tablero-recepcion.component';
import { RecepcionReservasComponent } from './features/recepcion-reservas/recepcion-reservas.component';
import { PanelRpaComponent } from './features/panel-rpa/panel-rpa.component';
import { LoginComponent } from './features/login/login.component';

export const routes: Routes = [
  { path: '', redirectTo: 'portal-huesped', pathMatch: 'full' },
  { path: 'portal-huesped', component: PortalHuespedComponent },
  { path: 'login', component: LoginComponent },
  { path: 'tablero-recepcion', component: TableroRecepcionComponent, canActivate: [authGuard] },
  { path: 'recepcion-reservas', component: RecepcionReservasComponent, canActivate: [authGuard] },
  { path: 'panel-rpa', component: PanelRpaComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'portal-huesped' }
];
