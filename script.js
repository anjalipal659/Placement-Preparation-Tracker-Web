document.addEventListener("DOMContentLoaded", () => {

    /* ================================
       ELEMENTS
    ================================= */

    const heatmapGrid = document.getElementById("heatmapGrid");
    const monthLabels = document.getElementById("monthLabels");
    const yearSelector = document.getElementById("yearSelector");
    const activityYearText = document.getElementById("activityYearText");

    const currentStreakEl = document.getElementById("currentStreak");
    const bestStreakEl = document.getElementById("bestStreak");
    const activeDaysEl = document.getElementById("activeDays");
    const totalActivitiesEl = document.getElementById("totalActivities");


    /* ================================
       CHECK ELEMENTS
    ================================= */

    if (
        !heatmapGrid ||
        !monthLabels ||
        !yearSelector ||
        !activityYearText ||
        !currentStreakEl ||
        !bestStreakEl ||
        !activeDaysEl ||
        !totalActivitiesEl
    ) {
        console.error("Activity Overview: required HTML elements are missing.");
        return;
    }


    /* ================================
       SETTINGS
    ================================= */

    const DEFAULT_YEAR = 2026;

    const months = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec"
    ];


    /* ================================
       DATE HELPERS
    ================================= */

    function normalizeDate(date) {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return d;
    }


    function getToday() {
        return normalizeDate(new Date());
    }


    function getDateKey(date) {
        const d = normalizeDate(date);

        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }


    function formatDate(date) {
        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }


    /* ================================
       LOCAL STORAGE
    ================================= */

    const STORAGE_KEY = "ppt_activity_data";


    function loadSavedActivities() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (!saved) {
                return {};
            }

            const parsed = JSON.parse(saved);

            if (
                parsed &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
            ) {
                return parsed;
            }

            return {};

        } catch (error) {
            console.error("Unable to load saved activities:", error);
            return {};
        }
    }


    const savedActivities = loadSavedActivities();


    /* ================================
       DEMO DATA FOR 2026
       
       2027 stays empty.
    ================================= */

    function generateDemoActivity(date) {

        const d = normalizeDate(date);
        const today = getToday();

        if (d > today) {
            return 0;
        }

        const year = d.getFullYear();

        if (year !== 2026) {
            return 0;
        }


        /*
           Current streak:
           Last 27 days of 2026 are active.
        */

        const currentStreakStart =
            new Date(2026, 6, 11);

        if (d >= currentStreakStart && d <= today) {
            return activityValue(d, 2, 4);
        }


        /*
           Previous 42-day streak.
        */

        const bestStreakStart =
            new Date(2026, 3, 15);

        const bestStreakEnd =
            new Date(2026, 4, 26);

        if (
            d >= bestStreakStart &&
            d <= bestStreakEnd
        ) {
            return activityValue(d, 1, 4);
        }


        /*
           Remaining past dates:
           deterministic GitHub-style activity.
        */

        const timestamp =
            Math.floor(d.getTime() / 86400000);

        const random =
            Math.abs(
                Math.sin(timestamp * 12.9898) *
                43758.5453
            ) % 1;


        if (random < 0.25) {
            return 0;
        }

        if (random < 0.50) {
            return 1;
        }

        if (random < 0.73) {
            return 2;
        }

        if (random < 0.90) {
            return 3;
        }

        return 4;
    }


    function activityValue(date, minimum, maximum) {

        const timestamp =
            Math.floor(
                normalizeDate(date).getTime() / 86400000
            );

        const random =
            Math.abs(
                Math.sin(timestamp * 17.371) *
                43758.5453
            ) % 1;

        const range =
            maximum - minimum + 1;

        return minimum +
            Math.floor(random * range);
    }


    /* ================================
       GET ACTIVITY
    ================================= */

    function getActivity(date) {

        const key = getDateKey(date);


        /*
           Real saved activity has priority.
        */

        if (
            Object.prototype.hasOwnProperty.call(
                savedActivities,
                key
            )
        ) {

            const savedValue =
                Number(savedActivities[key]);

            if (
                Number.isFinite(savedValue) &&
                savedValue >= 0
            ) {
                return Math.min(
                    4,
                    Math.floor(savedValue)
                );
            }
        }


        /*
           Demo data for 2026.
        */

        if (
            normalizeDate(date).getFullYear() === 2026
        ) {
            return 0;
        }


        /*
           2027 is initially empty.
        */

        return 0;
    }


    /* ================================
       CREATE EMPTY CELL
    ================================= */

    function createEmptyCell() {

        const cell =
            document.createElement("div");

        cell.className =
            "activity-cell empty-cell";

        return cell;
    }


    /* ================================
       CREATE ACTIVITY CELL
    ================================= */

    function createActivityCell(date, activity) {

        const cell =
            document.createElement("div");

        cell.className =
            "activity-cell";


        const level =
            Math.max(
                0,
                Math.min(
                    4,
                    Number(activity) || 0
                )
            );


        cell.classList.add(
            `level-${level}`
        );


        if (level === 0) {

            cell.title =
                `${formatDate(date)} • No activity`;

        } else {

            cell.title =
                `${formatDate(date)} • ${level} ${
                    level === 1
                        ? "activity"
                        : "activities"
                }`;
        }


        return cell;
    }


    /* ================================
       MONTH LABELS
    ================================= */

    function generateMonthLabels() {

        monthLabels.innerHTML = "";

        months.forEach(month => {

            const span =
                document.createElement("span");

            span.textContent = month;

            monthLabels.appendChild(span);
        });
    }


    /* ================================
       HEATMAP
    ================================= */

    function generateHeatmap(year) {

        year = Number(year);


        if (!Number.isInteger(year)) {
            year = DEFAULT_YEAR;
        }


        /*
           Clear old grid.
        */

        heatmapGrid.innerHTML = "";


        /*
           Update year text.
        */

        activityYearText.textContent =
            year;


        /*
           Generate month labels.
        */

        generateMonthLabels();


        /*
           GitHub style grid.
        */

        heatmapGrid.style.display =
            "grid";

        heatmapGrid.style.gridTemplateRows =
            "repeat(7, 14px)";

        heatmapGrid.style.gridAutoFlow =
            "column";

        heatmapGrid.style.gridAutoColumns =
            "14px";


        /*
           Date range.
        */

        const startDate =
            normalizeDate(
                new Date(year, 0, 1)
            );

        const endDate =
            normalizeDate(
                new Date(year, 11, 31)
            );


        /*
           Sunday = 0
           Monday = 1
           ...
           Saturday = 6
        */

        const firstDay =
            startDate.getDay();


        /*
           Statistics.
        */

        let activeDays = 0;
        let totalActivities = 0;
        let bestStreak = 0;
        let runningStreak = 0;


        /*
           Empty cells before January 1.
        */

        for (
            let i = 0;
            i < firstDay;
            i++
        ) {

            heatmapGrid.appendChild(
                createEmptyCell()
            );
        }


        /*
           Generate every day.
        */

        const currentDate =
            new Date(startDate);


        while (
            currentDate <= endDate
        ) {

            const date =
                new Date(currentDate);


            const activity =
                getActivity(date);


            /*
               Statistics.
            */

            if (activity > 0) {

                activeDays++;

                totalActivities +=
                    activity;

                runningStreak++;


                if (
                    runningStreak >
                    bestStreak
                ) {

                    bestStreak =
                        runningStreak;
                }

            } else {

                runningStreak = 0;
            }


            /*
               Add cell.
            */

            heatmapGrid.appendChild(
                createActivityCell(
                    date,
                    activity
                )
            );


            /*
               Next day.
            */

            currentDate.setDate(
                currentDate.getDate() + 1
            );
        }


        /* ================================
           CURRENT STREAK
        ================================= */

        let currentStreak = 0;

        const today =
            getToday();


        /*
           Current streak only for current year.
        */

        if (
            year === today.getFullYear()
        ) {

            const checkDate =
                new Date(today);


            while (
                checkDate >= startDate
            ) {

                const activity =
                    getActivity(checkDate);


                if (activity > 0) {

                    currentStreak++;

                } else {

                    break;
                }


                checkDate.setDate(
                    checkDate.getDate() - 1
                );
            }
        }


        /* ================================
           UPDATE STAT CARDS
        ================================= */

        currentStreakEl.textContent =
            currentStreak;

        bestStreakEl.textContent =
            bestStreak;

        activeDaysEl.textContent =
            activeDays;

        totalActivitiesEl.textContent =
            totalActivities;


        /*
           Debug information.
        */

        console.log(
            "Activity Overview",
            {
                year,
                activeDays,
                totalActivities,
                bestStreak,
                currentStreak
            }
        );
    }


    /* ================================
       YEAR SELECTOR
    ================================= */

    yearSelector.addEventListener(
        "change",
        function () {

            const selectedYear =
                Number(this.value);

            generateHeatmap(
                selectedYear
            );
        }
    );


    /* ================================
       INITIAL LOAD
    ================================= */

    yearSelector.value =
        String(DEFAULT_YEAR);

    generateHeatmap(
        DEFAULT_YEAR
    );


    /* ================================
       GLOBAL DEBUG FUNCTION
    ================================= */

    window.generatePlacementHeatmap =
        generateHeatmap;


    // Replace browser-stored values with counts of saved records
    (sessionStorage.getItem("auth") ? window.authFetch(window.API_URL) : Promise.reject("not signed in"))
        .then(r => r.ok ? r.json() : Promise.reject(r.status))
        .then(rows => {
            Object.keys(savedActivities).forEach(k => delete savedActivities[k]);
            rows.filter(r => r.type !== "goal").forEach(r => {
                savedActivities[r.date] = (savedActivities[r.date] || 0) + 1;
            });
            yearSelector.dispatchEvent(new Event("change"));
        })
        .catch(e => console.error("Activity API unavailable:", e));

});

