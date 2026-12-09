import {AdminAppearance} from '@/components/admin-appearance';
import './appearance.css';
import {OfflineStatus} from '@/components/offline-status';
export default function AdminLayout({children}:{children:React.ReactNode}){return <AdminAppearance><OfflineStatus/>{children}</AdminAppearance>}
