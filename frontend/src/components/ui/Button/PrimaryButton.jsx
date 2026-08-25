const PrimaryButton = (
  {
    children,
    className = '',
    type = 'button',
    ...props
  }
) => {
  return (
    <button
      type={type}
      className={`
        group relative flex items-center overflow-hidden
        rounded-md bg-[#2563eb]! px-6 py-3
        font-medium shadow-[0_8px_20px_#2563eb38]
        transition-all
        disabled:pointer-events-none disabled:opacity-60
        ${className}
      `}
      {...props}
    >
      <span
        aria-hidden="true"
        className="
          absolute right-0 top-0 inline-block size-4
          rounded bg-[#1e40af]!
          transition-all duration-500 ease-in-out
          group-hover:-mr-4 group-hover:-mt-4
        "
      >
        <span
          className="
            absolute right-0 top-0 size-5
            -translate-y-1/2 translate-x-1/2 rotate-45
            bg-white
          "
        />
      </span>

      <span
        aria-hidden="true"
        className="
          absolute bottom-0 left-0 inline-block size-4 rotate-180
          rounded bg-[#1e40af]!
          transition-all duration-500 ease-in-out
          group-hover:-mb-4 group-hover:-ml-4
        "
      >
        <span
          className="
            absolute right-0 top-0 size-5
            -translate-y-1/2 translate-x-1/2 rotate-45
            bg-white
          "
        />
      </span>

      <span
        aria-hidden="true"
        className="
          absolute bottom-0 left-0 h-full w-full
          -translate-x-full rounded-md bg-[#1d4ed8]!
          transition-all delay-200 duration-500 ease-in-out
          group-hover:translate-x-0
        "
      />

      <span
        className="
          relative w-full text-left text-white
          transition-colors duration-200 ease-in-out
        "
      >
        {children}
      </span>
    </button>
  )
};

export default PrimaryButton