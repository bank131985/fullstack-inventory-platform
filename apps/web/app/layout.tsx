import './globals.css';
import type { ReactNode } from 'react';
export const metadata={title:'Stockroom | Inventory Platform',description:'Inventory engineering portfolio'};
export default function RootLayout({children}:{children:ReactNode}){return <html lang="en"><body>{children}</body></html>}
