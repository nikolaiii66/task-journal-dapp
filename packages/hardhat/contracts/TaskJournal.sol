// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title TaskJournal — журнал выполнения задач («выполнил / не выполнил»)
/// @notice Владелец создаёт задачи; любой адрес отмечает по задаче свой статус.
contract TaskJournal {
    struct Task {
        string title;
        bool exists;
        uint256 doneCount;
        uint256 notDoneCount;
    }

    address public immutable owner;
    uint256 public taskCount;

    mapping(uint256 => Task) private tasks;
    mapping(uint256 => mapping(address => bool)) private status;
    mapping(uint256 => mapping(address => bool)) private hasStatus;

    event TaskCreated(uint256 indexed taskId, string title);
    event TaskStatusChanged(uint256 indexed taskId, address indexed user, bool completed);

    modifier onlyOwner() {
        require(msg.sender == owner, "TaskJournal: caller is not the owner");
        _;
    }

    modifier taskExists(uint256 taskId) {
        require(tasks[taskId].exists, "TaskJournal: task does not exist");
        _;
    }

    constructor(address _owner) {
        require(_owner != address(0), "TaskJournal: owner is zero address");
        owner = _owner;
    }

    /// @notice Создать задачу (только владелец).
    function createTask(string calldata title) external onlyOwner returns (uint256 taskId) {
        require(bytes(title).length > 0, "TaskJournal: empty title");
        taskId = taskCount;
        tasks[taskId] = Task({ title: title, exists: true, doneCount: 0, notDoneCount: 0 });
        taskCount = taskId + 1;
        emit TaskCreated(taskId, title);
    }

    /// @notice Отметить по задаче свой статус: true — «выполнил», false — «не выполнил».
    function setTaskStatus(uint256 taskId, bool completed) external taskExists(taskId) {
        Task storage task = tasks[taskId];

        // Если адрес уже отмечался, убираем прежнюю отметку из счётчиков.
        if (hasStatus[taskId][msg.sender]) {
            if (status[taskId][msg.sender]) task.doneCount--;
            else task.notDoneCount--;
        }

        status[taskId][msg.sender] = completed;
        hasStatus[taskId][msg.sender] = true;
        if (completed) task.doneCount++;
        else task.notDoneCount++;

        emit TaskStatusChanged(taskId, msg.sender, completed);
    }

    /// @notice Данные задачи: название и сколько адресов отметили «выполнил» / «не выполнил».
    function getTask(
        uint256 taskId
    ) external view taskExists(taskId) returns (string memory title, uint256 doneCount, uint256 notDoneCount) {
        Task storage task = tasks[taskId];
        return (task.title, task.doneCount, task.notDoneCount);
    }

    function getTaskCount() external view returns (uint256) {
        return taskCount;
    }

    /// @notice Статус адреса по задаче. marked = false, если адрес ещё ничего не отмечал.
    function getStatus(
        uint256 taskId,
        address user
    ) external view taskExists(taskId) returns (bool marked, bool completed) {
        return (hasStatus[taskId][user], status[taskId][user]);
    }
}
