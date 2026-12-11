"use client";

export function PlayfulCatsOverlay() {
  return (
    <div
      aria-hidden="true"
      data-testid="playful-cats-overlay"
      className="fixed bottom-0 inset-x-0 z-20 pointer-events-none overflow-hidden h-14 select-none"
    >
      {/* Sutil vinheta inferior para destacar as silhuetas douradas sem atrapalhar a leitura */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0B0B0D]/80 via-[#0B0B0D]/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/35 to-transparent" />

      {/* Gatinho 1: caminhando suavemente de um lado para o outro */}
      <div
        data-testid="walking-cat"
        className="cat-patrol-track absolute bottom-0 left-0 w-14 h-11 flex items-end"
      >
        <svg
          viewBox="0 0 64 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="cat-walk-bob w-14 h-11 overflow-visible drop-shadow-[0_0_6px_rgba(245,158,11,0.38)]"
        >
          {/* Rabo elegante balançando */}
          <path
            d="M16 25 C8 22, 6 12, 11 7 C13 5, 16 6, 15 9"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="cat-tail-sway"
          />

          {/* Patas alternadas (par traseiro/dianteiro A) */}
          <path
            d="M21 31 L19 41"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="cat-leg-a"
          />
          <path
            d="M40 31 L42 41"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="cat-leg-a"
          />

          {/* Patas alternadas (par traseiro/dianteiro B) */}
          <path
            d="M26 31 L28 41"
            stroke="#D97706"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="cat-leg-b"
          />
          <path
            d="M44 31 L41 41"
            stroke="#D97706"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="cat-leg-b"
          />

          {/* Corpo e cabeça em silhueta grafite com contorno ouro âmbar */}
          <path
            d="M16 26 C16 20, 23 18, 33 19 C39 19, 43 17, 45 14 L46 8 L50 12 C52 12, 54 12, 56 12 L59 8 L60 15 C61 18, 60 22, 56 24 C53 25, 50 25, 48 26 C46 31, 41 32, 32 32 C23 32, 17 31, 16 26 Z"
            fill="#141418"
            stroke="#F59E0B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Olhinho âmbar brilhante */}
          <circle cx="55" cy="17.5" r="1.35" fill="#FBBF24" />
          {/* Detalhe sutil de coleira cobre */}
          <path
            d="M45.5 22.5 C47.5 23.5, 49.5 23.5, 51 22.8"
            stroke="#D97706"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Gatinho 2: sentado no canto direito brincando com uma bolinha luminosa âmbar */}
      <div className="absolute right-3 sm:right-8 bottom-0 flex items-end gap-1">
        {/* Bolinha luminosa âmbar quicando devagarinho */}
        <div
          data-testid="amber-ball"
          className="amber-ball-bounce relative mb-1 mr-1"
        >
          <svg
            viewBox="0 0 18 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-3.5 h-3.5 overflow-visible drop-shadow-[0_0_8px_rgba(245,158,11,0.75)]"
          >
            <defs>
              <radialGradient id="amberOrbGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </radialGradient>
            </defs>
            <circle cx="9" cy="9" r="5.5" fill="url(#amberOrbGrad)" />
            <circle cx="7.3" cy="7.1" r="1.4" fill="#FFFBEB" fillOpacity="0.8" />
          </svg>
        </div>

        {/* Gatinho sentado abanando o rabo e dando pulinhos */}
        <div data-testid="sitting-cat" className="w-12 h-12 flex items-end">
          <svg
            viewBox="0 0 54 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="cat-sit-hop w-12 h-12 overflow-visible drop-shadow-[0_0_6px_rgba(245,158,11,0.38)]"
          >
            {/* Rabo abanando atrás do gatinho sentado */}
            <path
              d="M37 40 C46 39, 50 31, 46 24 C44 21, 41 22, 42 25"
              stroke="#F59E0B"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="cat-sit-tail-wag"
            />

            {/* Patinha dianteira brincando com a bolinha */}
            <path
              d="M19 31 C14 31, 10 29, 8 27"
              stroke="#F59E0B"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="cat-paw-bat"
            />

            {/* Silhueta do gatinho sentado olhando para a esquerda */}
            <path
              d="M19 43 L36 43 C38 43, 39 39, 38 33 C37 26, 33 22, 30 20 C32 17, 32 13, 30 10 L29 4 L25 9 C23 8.5, 21 8.5, 19 9 L16 4 L15 11 C13 14, 14 19, 17 21 C15 25, 16 32, 17 39 C17 41.5, 17.5 43, 19 43 Z"
              fill="#141418"
              stroke="#F59E0B"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />

            {/* Olhinhos âmbar atentos na bolinha */}
            <circle cx="18.2" cy="14.2" r="1.25" fill="#FBBF24" />
            <circle cx="23.2" cy="14.2" r="1.25" fill="#FBBF24" />

            {/* Bigodinho delicado dourado */}
            <path
              d="M13.5 16.5 L10 16 M13.5 18 L10.5 18.8"
              stroke="#F59E0B"
              strokeOpacity="0.65"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

export default PlayfulCatsOverlay;
