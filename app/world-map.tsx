"use client";
import { useState, useId } from "react";
import { initialConditions, type Conditions } from "./simulation";

type Props = {
  conditions?: Conditions;
  day: number;
  selected: string;
  onSelect: (name: string) => void;
  zoom: number;
  layer: string;
};
const trees = [
  [180, 244],
  [208, 225],
  [150, 268],
  [220, 280],
  [245, 250],
  [190, 305],
  [260, 302],
  [286, 275],
  [527, 340],
  [557, 319],
  [578, 350],
  [600, 330],
  [553, 373],
  [615, 294],
  [641, 316],
  [645, 268],
  [680, 283],
  [350, 160],
  [380, 145],
  [406, 163],
  [435, 140],
  [457, 165],
  [321, 185],
  [300, 163],
  [473, 192],
  [707, 257],
  [705, 313],
  [663, 354],
  [320, 365],
  [351, 389],
  [370, 370],
  [291, 348],
];
function Tree({
  x,
  y,
  i,
  drought = false,
}: {
  x: number;
  y: number;
  i: number;
  drought?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="7" rx="12" ry="5" fill="#516b4220" />
      <path d="M0 -8V7" stroke="#887659" strokeWidth="3" />
      <path
        d="M0 -39L-13 -15H-8L-17 -2H17L8 -15H13Z"
        fill={
          (drought
            ? ["#a29b68", "#a3a376", "#8e9468"]
            : ["#63856b", "#7a9574", "#4f7863"])[i % 3]
        }
      />
      <path d="M0 -39V-2H17L8 -15H13Z" fill="#375d4e" opacity=".23" />
    </g>
  );
}
function Building({ x, y, type = 0 }: { x: number; y: number; type?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="13" rx="34" ry="13" fill="#556149" opacity=".12" />
      {type === 2 ? (
        <>
          <path d="M-30 0L0 -16L30 0L0 17Z" fill="#c5bba6" />
          <path d="M-23 -4V-35L0 -23V9Z" fill="#e2d6b9" />
          <path d="M0 -23L24 -36V-4L0 9Z" fill="#c0b899" />
          <path d="M-27 -36L0 -54L28 -37L0 -21Z" fill="#879a8d" />
          <path d="M-4 -26V-53L4 -57V-30Z" fill="#d3dbca" />
          <path d="M0 -55V-75" stroke="#687a66" strokeWidth="2" />
          <path d="M1 -75L19 -69L1 -63" fill="#dd8066" />
        </>
      ) : type === 1 ? (
        <>
          <path d="M-31 -2L0 -20L31 -2V17L0 34L-31 16Z" fill="#b9b99e" />
          <path d="M-31 -2L0 15V34L-31 16Z" fill="#dbd8bd" />
          <path d="M-36 -3L0 -30L36 -3L0 18Z" fill="#6d8b80" />
          <path d="M-36 -3L0 -30V18Z" fill="#91a394" />
          <path d="M-7 17V-2L7 -2V17" fill="#8b9e8f" />
          <path d="M-24 9L-17 13V23L-24 19Z" fill="#829a90" />
        </>
      ) : (
        <>
          <path d="M-22 -7L0 -20L24 -7V17L0 31L-22 18Z" fill="#d1c9ae" />
          <path d="M-22 -7L0 6V31L-22 18Z" fill="#eee0c1" />
          <path d="M-27 -8L-6 -35L28 -10L0 8Z" fill="#b97e65" />
          <path d="M-27 -8L-6 -35L0 8Z" fill="#d79d7e" />
          <path d="M7 10L15 5V17L7 22Z" fill="#7e9488" />
          <path d="M-13 13L-6 17V27L-13 23Z" fill="#b9a480" />
        </>
      )}
    </g>
  );
}
export default function WorldMap({
  day,
  selected,
  onSelect,
  zoom,
  layer,
  conditions = initialConditions,
}: Props) {
  const [hover, setHover] = useState("");
  const id = useId().replace(/:/g, "");
  const drought = conditions.weather === "Drought";
  const storm = conditions.weather === "Storm";
  const rain = storm || conditions.weather === "Rain";
  return (
    <svg
      className="world-svg"
      viewBox="0 0 860 490"
      role="img"
      aria-label={`Settlement map: ${conditions.weather} weather, ${conditions.shelters} new shelters and ${conditions.irrigation} irrigation channels`}
    >
      <defs>
        <pattern
          id={`${id}-dots`}
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".7" fill="#a5aea0" opacity=".35" />
        </pattern>
        <filter id={`${id}-shadow`}>
          <feDropShadow
            dx="0"
            dy="16"
            stdDeviation="14"
            floodColor="#485d43"
            floodOpacity=".12"
          />
        </filter>
        <linearGradient id={`${id}-land`} x2=".8" y2="1">
          <stop
            stopColor={drought ? "#dfd5a5" : storm ? "#becdbb" : "#d5ddbd"}
          />
          <stop
            offset="1"
            stopColor={drought ? "#c5ba88" : storm ? "#9fb6a2" : "#b3c9a2"}
          />
        </linearGradient>
      </defs>
      <rect width="860" height="490" fill={`url(#${id}-dots)`} />
      <g
        transform={`translate(${430 - 430 * zoom} ${245 - 245 * zoom}) scale(${zoom})`}
      >
        <g filter={`url(#${id}-shadow)`}>
          <path
            d="M108 251L359 102Q379 90 402 100L744 281L744 301L490 449Q470 458 450 446L108 269Z"
            fill="#a7b699"
          />
          <path
            d="M108 251L362 100Q380 91 402 101L744 281L490 430Q470 440 450 428Z"
            fill={`url(#${id}-land)`}
          />
          <path
            d="M108 251L450 428Q470 440 490 430L744 281V294L490 443Q470 452 450 442L108 263Z"
            fill="#8fa786"
            opacity=".5"
          />
          <path
            d="M263 163Q320 192 339 226T435 282Q474 290 494 323T598 366L562 387Q488 364 466 333T407 308Q339 288 319 254T238 179Z"
            fill={drought ? "#bcb285" : storm ? "#7babae" : "#91bbbc"}
          />
          <path
            d="M265 163Q322 199 341 230T430 287Q472 296 490 329T591 371"
            fill="none"
            stroke={drought ? "#a5b8a0" : "#c0dcce"}
            strokeWidth="4"
          />
          <path
            d="M330 166L610 315M241 278L478 149M308 327L558 189M386 369L655 223"
            stroke="#c7c9a8"
            strokeWidth="1"
            opacity=".6"
          />
          <path
            d="M292 266L493 159M367 354L599 228M341 210L580 336"
            stroke="#e0d7b7"
            strokeWidth="14"
            strokeLinejoin="round"
          />
          <path
            d="M292 266L493 159M367 354L599 228M341 210L580 336"
            stroke="#eee4c9"
            strokeWidth="9"
          />
          <path
            d="M338 241L373 223L397 237L363 256Z"
            fill="#b79772"
            stroke="#917d61"
            strokeWidth="1.5"
          />
          <path
            d="M340 234L365 249M348 230L373 245M357 226L382 241M366 222L391 237"
            stroke="#dbc5a0"
            strokeWidth="3"
          />
          <g transform="translate(506 266)">
            <path
              d="M-22 0L32 -30L70 -9L16 22Z"
              fill={drought ? "#c6af70" : "#aeaa7b"}
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M${-15 + i * 8} ${-1 + i * 4}l46 -26`}
                stroke={
                  drought
                    ? i % 2
                      ? "#cfbd80"
                      : "#b0a06c"
                    : i % 2
                      ? "#b6bc83"
                      : "#8e9d68"
                }
                strokeWidth="5"
              />
            ))}
          </g>
          {trees.slice(0, 19).map(([x, y], i) => (
            <Tree drought={drought} x={x} y={y} i={i} key={i} />
          ))}
          <Building x={417} y={214} type={2} />
          <Building x={467} y={239} type={1} />
          <Building x={397} y={281} />
          <Building x={438} y={305} />
          <Building x={493} y={196} />
          <Building x={535} y={218} />
          <Building x={365} y={304} type={1} />
          <Building x={480} y={337} />
          {trees.slice(19).map(([x, y], i) => (
            <Tree drought={drought} x={x} y={y} i={i} key={i} />
          ))}
          {Array.from({ length: Math.min(conditions.shelters, 4) }, (_, i) => (
            <Building key={`shelter-${i}`} x={315 + i * 35} y={253 + i * 20} />
          ))}
          {conditions.irrigation > 0 && (
            <g
              data-testid="map-irrigation"
              stroke="#75b4b8"
              strokeWidth="3"
              fill="none"
            >
              <path d="M475 286L542 247L581 269" />
              {Array.from(
                { length: Math.min(conditions.irrigation, 5) },
                (_, i) => (
                  <path key={i} d={`M${502 + i * 8} ${270 - i * 4}l26 15`} />
                ),
              )}
            </g>
          )}
          {day > 1 && <Building x={542} y={291} />}{" "}
          {day > 3 && <Building x={588} y={256} type={1} />}
        </g>
        {layer === "Resources" && (
          <g fill="#faf5d8" stroke="#9a9866" strokeWidth="1.5">
            {[
              [240, 250],
              [550, 275],
              [620, 325],
            ].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="17" />
                <text
                  x={x}
                  y={y + 5}
                  fontSize="15"
                  textAnchor="middle"
                  fill="#6d774b"
                  stroke="none"
                >
                  {["♧", "♨", "♧"][i]}
                </text>
              </g>
            ))}
          </g>
        )}
        {[
          { name: "Atlas", x: 427, y: 189, color: "#ca7c5b", symbol: "A" },
          { name: "Nova", x: 534, y: 233, color: "#68938c", symbol: "N" },
          { name: "Sage", x: 368, y: 281, color: "#8b83a4", symbol: "S" },
        ].map((a) => (
          <g
            className="map-agent"
            key={a.name}
            transform={`translate(${a.x} ${a.y})`}
            onClick={() => onSelect(a.name)}
            onMouseEnter={() => setHover(a.name)}
            onMouseLeave={() => setHover("")}
            tabIndex={0}
            role="button"
            aria-label={`Talk to ${a.name}`}
            onKeyDown={(e) => e.key === "Enter" && onSelect(a.name)}
          >
            <circle
              r="22"
              fill={a.color}
              opacity=".15"
              className="agent-pulse"
            />
            <circle r="14" fill={a.color} stroke="#fff8ec" strokeWidth="3" />
            <text
              y="4"
              textAnchor="middle"
              fill="white"
              fontSize="11"
              fontWeight="700"
            >
              {a.symbol}
            </text>
            {(selected === a.name || hover === a.name) && (
              <g>
                <rect
                  x="-37"
                  y="-48"
                  width="74"
                  height="25"
                  rx="6"
                  fill="#303d34"
                />
                <text
                  x="0"
                  y="-32"
                  textAnchor="middle"
                  fill="white"
                  fontSize="11"
                >
                  {a.name} ↗
                </text>
              </g>
            )}
          </g>
        ))}
      </g>
      {rain && (
        <g
          className="map-rain"
          stroke={storm ? "#809b99" : "#9bb8b2"}
          strokeWidth="1.5"
          opacity=".35"
          pointerEvents="none"
        >
          {Array.from({ length: 38 }, (_, i) => (
            <path
              key={i}
              d={`M${140 + ((i * 67) % 590)} ${70 + ((i * 47) % 300)}l-6 14`}
            />
          ))}
        </g>
      )}
      <g
        transform="translate(765 395)"
        stroke="#81917b"
        strokeWidth="1.5"
        fill="none"
      >
        <path d="M0 -21V21M-21 0H21M0 -21L-5 -7L0 -10L5 -7Z" />
        <text
          x="0"
          y="-29"
          textAnchor="middle"
          fontSize="10"
          fill="#81917b"
          stroke="none"
        >
          N
        </text>
      </g>
    </svg>
  );
}
