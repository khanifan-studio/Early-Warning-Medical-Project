import spilLogo from "../../assets/spil_logo.png";
import Navprofile from "../navprofile";

function Navbar() {
  return (
    <header className="h-16 bg-gray-50 border-b border-gray-200 px-4 flex items-center justify-between">
      {/* Logo + Judul (kiri) */}
      <div className="flex items-center h-full gap-3">
        <img src={spilLogo} alt="SPIL Logo" className="h-7 object-contain" />
        <h1 className="text-xl font-semibold text-gray-800 truncate">
          Medical Early Warning System
        </h1>
      </div>

      {/* User info (kanan) */}
      <Navprofile />
    </header>
  );
}

export default Navbar;
