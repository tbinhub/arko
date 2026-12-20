import { componentBorderStyles } from "@/features/diagram/nodes/component/component-node.types";

type BorderStyle = (typeof componentBorderStyles)[number];

function BorderStylePreview({ style }: { style: BorderStyle }) {
    return (
        <svg viewBox="0 0 16 16" className="size-4 text-foreground" aria-hidden="true">
            {style === "none" ? (
                <>
                    <path
                        d="M1.5 8H14.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        opacity="0.25"
                    />
                    <path
                        d="M4 13L12 3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                </>
            ) : (
                <path
                    d="M1.5 8H14.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeDasharray={
                        style === "dashed" ? "3 2.5" : style === "dotted" ? "0.01 3" : undefined
                    }
                    strokeLinecap={style === "solid" ? "butt" : "round"}
                />
            )}
        </svg>
    );
}

// Options of a border style select that show a small line sample in place of the name
export const borderStyleOptions = componentBorderStyles.map((value) => ({
    value,
    label: value[0].toUpperCase() + value.slice(1),
    icon: <BorderStylePreview style={value} />,
}));
