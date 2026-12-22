document.addEventListener("DOMContentLoaded", function () {
    let recordPlayersDataTable = null;
    let currentRecordPosition = "all";
    let currentRecordSort = "games";

    const columnIndexToField = {
        1: "games",
        2: "total_points",
        3: "points_per_game"
    };

    const fieldToColumnIndex = {
        games: 1,
        total_points: 2,
        points_per_game: 3
    };

    async function loadTopPerformances(position = "all") {
        let query = supabaseClient.from("top_10_performances").select("*")
            .order("points", { ascending: false })
            .order("year", { ascending: true })
            .order("week", { ascending: true })
            .limit(10);

        if (position !== "all") {
            query = query.eq("position", position);
        }

        const { data, error } = await query;

        if (error) {
            console.error("Fehler beim Laden der Daten von top_performances:", error);
            return;
        }

        const tableBody = document.getElementById("top-performances-table");
        tableBody.innerHTML = "";

        data.forEach(row => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${row.points.toFixed(2)}</td>
                <td>${row.player}</td>
                <td>${row.year}/${row.week}</td>
                <td>${row.manager}</td>
            `;
            tableBody.appendChild(tr);
        });
    }

    async function loadRecordPlayers(position = currentRecordPosition, sortBy = currentRecordSort) {
        const allowedSorts = ["games", "total_points", "points_per_game"];
        const sortColumn = allowedSorts.includes(sortBy) ? sortBy : "games";

        currentRecordPosition = position;
        currentRecordSort = sortColumn;

        let query = supabaseClient.from("record_players").select("*")
            .order(sortColumn, { ascending: false, nullsFirst: false })
            .order("total_points", { ascending: false })
            .limit(10);

        if (position !== "all") {
            query = query.eq("position", position);
        }

        if (sortColumn === "points_per_game") {
            query = query.gte("games", 5);
        }

        const { data, error } = await query;

        if (error) {
            console.error("Fehler beim Laden von record_players:", error);
            return;
        }

        const tableEl = $("#record-players-table-el");

        if (recordPlayersDataTable) {
            recordPlayersDataTable.off("order.dt");
            recordPlayersDataTable.destroy();
            recordPlayersDataTable = null;
        }

        const tableBody = document.getElementById("record-players-table");
        tableBody.innerHTML = "";

        data.forEach(row => {
            const ppgNum = row.points_per_game != null
                ? Number(row.points_per_game)
                : (row.games > 0 ? row.total_points / row.games : 0);

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${row.player_name}</td>
                <td>${row.games}</td>
                <td>${Number(row.total_points).toFixed(2)}</td>
                <td>${ppgNum.toFixed(2)}</td>
                <td>${row.years_played}</td>
                <td>${row.managers}</td>
            `;
            tableBody.appendChild(tr);
        });

        const activeColIndex = fieldToColumnIndex[sortColumn] ?? 1;

        recordPlayersDataTable = new DataTable("#record-players-table-el", {
            searching: false,
            info: false,
            paging: false,
            lengthChange: false,
            order: [[activeColIndex, "desc"]],
            columnDefs: [
                { orderable: false, targets: [0, 4, 5] },
                { orderSequence: ["desc"], targets: [1, 2, 3] }
            ]
        });

        tableEl.on("order.dt", function () {
            const currentOrder = recordPlayersDataTable.order();
            if (!currentOrder || !currentOrder.length) return;

            const clickedColIndex = currentOrder[0][0];
            const nextSortField = columnIndexToField[clickedColIndex];

            if (nextSortField && nextSortField !== currentRecordSort) {
                loadRecordPlayers(currentRecordPosition, nextSortField);
            }
        });
    }

    document.querySelectorAll('input[name="position-1"]').forEach(input => {
        input.addEventListener("change", (event) => {
            const pos = event.target.id.replace("-1", "");
            loadTopPerformances(pos);
        });
    });

    document.querySelectorAll('input[name="position-2"]').forEach(input => {
        input.addEventListener("change", (event) => {
            const pos = event.target.id.replace("-2", "");
            loadRecordPlayers(pos, currentRecordSort);
        });
    });

    loadTopPerformances();
    loadRecordPlayers();
});
